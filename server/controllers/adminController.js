const User = require('../models/User');
const Book = require('../models/Book');
const LibraryTransaction = require('../models/LibraryTransaction');
const Canteen = require('../models/Canteen');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const Event = require('../models/Event');
const Club = require('../models/Club');
const Update = require('../models/Update');
const Alumni = require('../models/Alumni');
const EventProposal = require('../models/EventProposal');
const ActivityLog = require('../models/ActivityLog');
const AcademicCalendar = require('../models/AcademicCalendar');
const { createNotification, notifyAll } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');
const { emitToUser, emitToClub, emitGlobal } = require('../services/realtimeService');
const { cacheWrap, cacheInvalidatePrefix } = require('../services/cacheService');

// @desc   Real aggregated platform statistics for Super Admin Dashboard
// @route  GET /api/admin/stats
const getAdminStats = async (req, res) => {
  try {
    const { data: payload } = await cacheWrap('cache:admin:stats', 25, async () => {
      const [
        totalStudents,
        totalTeachers,
        totalUsers,
        booksIssued,
        totalBooks,
        upcomingEvents,
        activeClubs,
        totalUpdates,
        totalAlumni,
        pendingProposals,
        orders,
        activeOverdueCount,
      ] = await Promise.all([
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'teacher' }),
        User.countDocuments(),
        LibraryTransaction.countDocuments({ status: { $in: ['ISSUED', 'OVERDUE'] } }),
        Book.countDocuments({ archived: { $ne: true } }),
        Event.countDocuments({ status: { $in: ['Upcoming', 'Ongoing'] } }),
        Club.countDocuments(),
        Update.countDocuments({ expiresAt: { $gt: new Date() } }),
        Alumni.countDocuments(),
        EventProposal.countDocuments({ status: { $in: ['SUBMITTED', 'UNDER_REVIEW'] } }),
        Order.find().select('totalAmount paymentStatus status createdAt').lean(),
        LibraryTransaction.countDocuments({ status: 'ISSUED', dueDate: { $lt: new Date() } }),
      ]);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const ordersToday = orders.filter((o) => new Date(o.createdAt) >= today).length;
      const totalOrders = orders.length;
      const totalRevenue = orders
        .filter((o) => o.paymentStatus === 'SUCCESS' && o.status !== 'CANCELLED')
        .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

      // Real last-7-days aggregate analytics
      const dailyAnalytics = [];
      for (let i = 6; i >= 0; i--) {
        const dStart = new Date();
        dStart.setDate(dStart.getDate() - i);
        dStart.setHours(0, 0, 0, 0);
        const dEnd = new Date(dStart);
        dEnd.setHours(23, 59, 59, 999);

        const dayOrders = orders.filter((o) => {
          const dt = new Date(o.createdAt);
          return dt >= dStart && dt <= dEnd;
        });
        const dayRevenue = dayOrders
          .filter((o) => o.paymentStatus === 'SUCCESS' && o.status !== 'CANCELLED')
          .reduce((s, o) => s + (o.totalAmount || 0), 0);

        dailyAnalytics.push({
          day: dStart.toLocaleDateString('en-US', { weekday: 'short' }),
          orders: dayOrders.length,
          revenue: dayRevenue,
        });
      }

      return {
        stats: {
          totalStudents,
          totalTeachers,
          totalUsers,
          booksIssued,
          overdueBooks: activeOverdueCount,
          totalBooks,
          ordersToday,
          totalOrders,
          upcomingEvents,
          activeClubs,
          totalUpdates,
          totalAlumni,
          pendingProposals,
          totalRevenue,
        },
        dailyAnalytics,
      };
    });

    return res.status(200).json({
      success: true,
      ...payload,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Canteen Aggregate Summaries (PRIVACY RULE: aggregate earnings & stats only — no sensitive payment credentials)
// @route  GET /api/admin/canteens-summary
const getCanteenSummaries = async (req, res) => {
  try {
    const canteens = await Canteen.find().sort({ name: 1 });
    const summaries = await Promise.all(
      canteens.map(async (c) => {
        const [orders, menuCount] = await Promise.all([
          Order.find({ canteen: c._id }).select('totalAmount status paymentStatus createdAt'),
          MenuItem.countDocuments({ canteen: c._id, isAvailable: true }),
        ]);
        const paid = orders.filter((o) => o.paymentStatus === 'SUCCESS' && o.status !== 'CANCELLED');
        const aggregateEarnings = paid.reduce((s, o) => s + (o.totalAmount || 0), 0);
        return {
          _id: c._id,
          name: c.name,
          slug: c.slug,
          location: c.location,
          operatingHours: c.operatingHours,
          totalOrders: orders.length,
          completedOrders: orders.filter((o) => o.status === 'COLLECTED').length,
          cancelledOrders: orders.filter((o) => o.status === 'CANCELLED').length,
          availableItemsCount: menuCount,
          aggregateEarnings,
        };
      })
    );
    return res.status(200).json({ success: true, canteens: summaries });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get all users for management
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create staff / managed user profile (Super Admin only)
// @route  POST /api/admin/users
const createManagedUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = 'teacher',
      enrollmentNo,
      branch,
      year,
      phone,
      bio,
      canteenId,
      activeStatus = true,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    const allowedRoles = ['student', 'teacher', 'librarian', 'canteen_owner', 'club_admin', 'club_sub_admin', 'super_admin'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ success: false, message: `Unsupported role: ${role}` });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'A user with this email already exists.' });
    }

    const prefixMap = {
      teacher: 'FAC',
      librarian: 'LIB',
      canteen_owner: 'CAN',
      club_admin: 'CLB',
      club_sub_admin: 'SUB',
      super_admin: 'ADM',
      student: 'STU',
    };
    const finalEnrollment = enrollmentNo
      ? String(enrollmentNo).trim().toUpperCase()
      : `${prefixMap[role] || 'USR'}-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;

    const existingEnrollment = await User.findOne({ enrollmentNo: finalEnrollment });
    if (existingEnrollment) {
      return res.status(400).json({ success: false, message: 'This ID / Enrollment number is already assigned.' });
    }

    let resolvedCanteen = null;
    if (role === 'canteen_owner') {
      if (!canteenId) {
        return res.status(400).json({
          success: false,
          message: 'Please assign a canteen outlet when creating a Canteen Owner.',
        });
      }
      resolvedCanteen = await Canteen.findById(canteenId);
      if (!resolvedCanteen) {
        return res.status(400).json({ success: false, message: 'Selected canteen outlet was not found.' });
      }
    }

    const defaultDeptMap = {
      teacher: 'Faculty & Academics',
      librarian: 'Central Library Directorate',
      canteen_owner: resolvedCanteen ? `${resolvedCanteen.name} Operations` : 'Campus Dining Services',
      super_admin: 'Campus Administration',
      club_admin: 'Student Clubs & Societies',
      club_sub_admin: 'Student Clubs & Societies',
      student: 'Computer Science & Engineering',
    };

    const created = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      role,
      enrollmentNo: finalEnrollment,
      branch: branch || defaultDeptMap[role] || 'Campus General',
      year: year || (role === 'student' ? '1st Year' : 'Staff'),
      phone: phone || '',
      bio: bio || '',
      canteenId: resolvedCanteen ? resolvedCanteen._id : null,
      canteenName: resolvedCanteen ? resolvedCanteen.name : '',
      canteenSlug: resolvedCanteen ? resolvedCanteen.slug : '',
      activeStatus: Boolean(activeStatus),
      quickPassId: `CP-${Math.floor(1000 + Math.random() * 9000)}`,
    });

    const safeUser = created.toObject();
    delete safeUser.password;

    await createNotification({
      userId: created._id,
      title: `👋 Welcome to Campus+ (${role.replace('_', ' ').toUpperCase()})`,
      message: `Your ${role.replace('_', ' ')} profile has been provisioned by Super Admin (${req.user.name}).`,
      type: 'system',
      link: '/profile',
    });

    await cacheInvalidatePrefix('cache:admin:');
    await logActivity({
      actor: req.user,
      action: 'MANAGED_USER_CREATED',
      module: 'ADMIN',
      targetModel: 'User',
      targetId: created._id,
      summary: `Provisioned ${role} profile for ${created.name} (${created.email})`,
    });

    return res.status(201).json({
      success: true,
      message: `${role.replace('_', ' ')} account created successfully`,
      user: safeUser,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update user profile, role, canteen assignment or status (Super Admin only)
// @route  PUT /api/admin/users/:id
const updateUserRole = async (req, res) => {
  try {
    const {
      role,
      activeStatus,
      name,
      email,
      enrollmentNo,
      branch,
      year,
      phone,
      bio,
      canteenId,
      password,
    } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const prevRole = user.role;
    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        const dup = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
        if (dup) {
          return res.status(400).json({ success: false, message: 'Email is already in use by another account.' });
        }
        user.email = normalizedEmail;
      }
    }
    if (enrollmentNo !== undefined && enrollmentNo.trim()) {
      const normalizedEnr = String(enrollmentNo).trim().toUpperCase();
      if (normalizedEnr !== user.enrollmentNo) {
        const dupEnr = await User.findOne({ enrollmentNo: normalizedEnr, _id: { $ne: user._id } });
        if (dupEnr) {
          return res.status(400).json({ success: false, message: 'Enrollment / Staff ID is already assigned.' });
        }
        user.enrollmentNo = normalizedEnr;
      }
    }
    if (name !== undefined && name.trim()) user.name = name.trim();
    if (branch !== undefined) user.branch = branch;
    if (year !== undefined) user.year = year;
    if (phone !== undefined) user.phone = phone;
    if (bio !== undefined) user.bio = bio;
    if (role) user.role = role;
    if (activeStatus !== undefined) user.activeStatus = activeStatus;
    if (password && String(password).length >= 6) {
      user.password = String(password);
    } else if (password && String(password).length > 0 && String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    const effectiveRole = role || user.role;
    if (effectiveRole === 'canteen_owner') {
      if (canteenId) {
        const resolvedCanteen = await Canteen.findById(canteenId);
        if (!resolvedCanteen) {
          return res.status(400).json({ success: false, message: 'Selected canteen outlet was not found.' });
        }
        user.canteenId = resolvedCanteen._id;
        user.canteenName = resolvedCanteen.name;
        user.canteenSlug = resolvedCanteen.slug;
      }
    } else if (role && role !== 'canteen_owner') {
      user.canteenId = null;
      user.canteenName = '';
      user.canteenSlug = '';
    }

    await user.save();

    await createNotification({
      userId: user._id,
      title: '🔑 Campus Role Updated',
      message: `Your Campus+ role has been updated (${prevRole} → ${user.role}).`,
      type: 'system',
      link: '/profile',
    });

    await logActivity({
      actor: req.user,
      action: 'USER_ROLE_UPDATED',
      module: 'ADMIN',
      targetModel: 'User',
      targetId: user._id,
      summary: `Updated ${user.email}: role ${prevRole} → ${user.role}`,
    });

    await cacheInvalidatePrefix('cache:admin:');
    const safeUser = user.toObject();
    delete safeUser.password;
    return res.status(200).json({ success: true, message: 'User updated successfully', user: safeUser });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete managed user profile (Super Admin only)
// @route  DELETE /api/admin/users/:id
const deleteManagedUser = async (req, res) => {
  try {
    if (String(req.user._id) === String(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Super Admin cannot delete their own active account.' });
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    await cacheInvalidatePrefix('cache:admin:');
    await logActivity({
      actor: req.user,
      action: 'MANAGED_USER_DELETED',
      module: 'ADMIN',
      targetModel: 'User',
      targetId: deleted._id,
      summary: `Removed user profile ${deleted.name} (${deleted.email}, ${deleted.role})`,
    });
    return res.status(200).json({ success: true, message: 'User profile removed' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get all Club Event Proposals for Super Admin Review
// @route  GET /api/admin/proposals
const getAllProposals = async (req, res) => {
  try {
    const { status } = req.query;
    const query = status && status !== 'ALL' ? { status } : {};
    const proposals = await EventProposal.find(query)
      .populate('club', 'name slug logo category')
      .populate('submittedBy', 'name email enrollmentNo')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, proposals });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Approve / Reject / Request Changes on Club Event Proposal (Auto-publishes Event on Approve)
// @route  PUT /api/admin/proposals/:proposalId
const reviewEventProposal = async (req, res) => {
  try {
    const { status, reviewNotes } = req.body;
    const proposal = await EventProposal.findById(req.params.proposalId).populate('club submittedBy');
    if (!proposal) return res.status(404).json({ success: false, message: 'Event proposal not found' });

    proposal.status = status;
    proposal.reviewNotes = reviewNotes || '';
    proposal.reviewedBy = req.user._id;
    proposal.reviewedAt = new Date();

    let createdEvent = null;
    if (status === 'APPROVED' && !proposal.publishedEvent) {
      createdEvent = await Event.create({
        title: proposal.title,
        description: proposal.description,
        organizer: proposal.submittedBy?._id || req.user._id,
        clubName: proposal.club?.name || 'Student Club',
        clubLogo: proposal.club?.logo || '',
        category: proposal.category || 'Technical',
        bannerImage: proposal.posterUrl,
        eventDate: proposal.proposedDate,
        dateDisplay: new Date(proposal.proposedDate).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        startTime: proposal.startTime,
        endTime: proposal.endTime,
        timeDisplay: `${proposal.startTime} - ${proposal.endTime}`,
        venue: proposal.venue,
        capacity: proposal.expectedParticipants || 150,
        status: 'Upcoming',
      });
      proposal.publishedEvent = createdEvent._id;

      await AcademicCalendar.create({
        title: createdEvent.title,
        type: 'CLUB_EVENT',
        date: createdEvent.eventDate,
        startTime: createdEvent.startTime,
        endTime: createdEvent.endTime,
        venue: createdEvent.venue,
        description: createdEvent.description,
        createdBy: req.user._id,
      });

      await notifyAll({
        roles: ['student', 'teacher'],
        title: `🎟️ New Official Event: ${createdEvent.title}`,
        message: `Organized by ${createdEvent.clubName} at ${createdEvent.venue} on ${createdEvent.dateDisplay}.`,
        type: 'event',
        link: '/events',
      });
    }

    await proposal.save();

    if (proposal.submittedBy?._id) {
      await createNotification({
        userId: proposal.submittedBy._id,
        title: `📋 Proposal ${status}: ${proposal.title}`,
        message:
          status === 'APPROVED'
            ? `Your event proposal '${proposal.title}' has been approved and published to the official Events directory!`
            : `Your event proposal '${proposal.title}' status changed to ${status}. ${reviewNotes || ''}`,
        type: 'event',
        link: '/club/events',
      });
      emitToUser(proposal.submittedBy._id, 'proposal:updated', proposal);
    }
    if (proposal.club?._id) {
      emitToClub(proposal.club._id, 'proposal:updated', proposal);
    }
    emitGlobal('event:updated', { proposal, createdEvent });

    await logActivity({
      actor: req.user,
      action: `PROPOSAL_${status}`,
      module: 'ADMIN',
      targetModel: 'EventProposal',
      targetId: proposal._id,
      summary: `${status} proposal '${proposal.title}' (${proposal.club?.name || 'Club'})`,
    });

    return res.status(200).json({
      success: true,
      message: status === 'APPROVED' ? 'Proposal approved & published to official Events!' : `Proposal updated to ${status}`,
      proposal,
      event: createdEvent,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Real Activity / Audit Logs from MongoDB
// @route  GET /api/admin/audit-logs
const getAuditLogs = async (req, res) => {
  try {
    const { module: mod, status, search } = req.query;
    const query = {};
    if (mod && mod !== 'ALL') query.module = mod;
    if (status && status !== 'ALL') query.status = status;
    if (search) {
      query.$or = [
        { actorEmail: { $regex: search, $options: 'i' } },
        { action: { $regex: search, $options: 'i' } },
        { summary: { $regex: search, $options: 'i' } },
      ];
    }

    const logs = await ActivityLog.find(query).sort({ createdAt: -1 }).limit(150);
    return res.status(200).json({ success: true, count: logs.length, logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAdminStats,
  getCanteenSummaries,
  getAllUsers,
  createManagedUser,
  updateUserRole,
  deleteManagedUser,
  getAllProposals,
  reviewEventProposal,
  getAuditLogs,
};
