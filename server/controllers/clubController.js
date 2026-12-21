const Club = require('../models/Club');
const ClubMember = require('../models/ClubMember');
const RecruitmentApplication = require('../models/RecruitmentApplication');
const EventProposal = require('../models/EventProposal');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const AcademicCalendar = require('../models/AcademicCalendar');
const Update = require('../models/Update');
const User = require('../models/User');
const { createNotification, notifyUsers, notifyByFilter } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');
const { emitToUser, emitToRole, emitToClub, emitGlobal } = require('../services/realtimeService');

const canManageClub = (user, club) => {
  if (!user) return false;
  if (user.role === 'super_admin' || user.role === 'admin') return true;
  if (!['club_admin', 'club_sub_admin'].includes(user.role)) return false;
  return user.clubId?.toString() === club._id.toString() || club.coordinator?.toString() === user._id.toString();
};

// @desc   Get all clubs with category & search filters
const getClubs = async (req, res) => {
  try {
    const { category, search } = req.query;
    const query = {};

    if (category && category !== 'All' && category !== 'All Guilds') {
      query.category = { $regex: category, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    const clubs = await Club.find(query).sort({ membersCount: -1 });

    let myMemberships = [];
    if (req.user) {
      const memberships = await ClubMember.find({ user: req.user._id });
      myMemberships = memberships.map((m) => m.club.toString());
    }

    const formatted = clubs.map((c) => ({
      ...c.toObject(),
      isMember: myMemberships.includes(c._id.toString()),
    }));

    return res.status(200).json({ success: true, count: formatted.length, clubs: formatted });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get logged-in student's active club memberships & recruitment applications
const getMyMemberships = async (req, res) => {
  try {
    const memberships = await ClubMember.find({ user: req.user._id })
      .populate('club', 'name slug logo category tagline recruitmentEnabled openPositions recruitmentEndDate')
      .sort({ joinedAt: -1 });

    const applications = await RecruitmentApplication.find({ student: req.user._id })
      .populate('club', 'name slug logo')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      memberships,
      applications,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get single club detail (with members, core team, updates, events, recruitment status)
const getClubById = async (req, res) => {
  try {
    const club = await Club.findOne({
      $or: [{ _id: req.params.id.match(/^[0-9a-fA-F]{24}$/) ? req.params.id : null }, { slug: req.params.id }],
    });

    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found' });
    }

    let isMember = false;
    let memberRole = null;
    let myApplication = null;
    if (req.user) {
      const membership = await ClubMember.findOne({ club: club._id, user: req.user._id });
      if (membership) {
        isMember = true;
        memberRole = membership.designation || membership.role;
      }
      myApplication = await RecruitmentApplication.findOne({ club: club._id, student: req.user._id }).sort({ createdAt: -1 });
    }

    const updates = await Update.find({
      $or: [{ club: club._id }, { organizationName: { $regex: club.name, $options: 'i' } }],
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .limit(10);

    const members = await ClubMember.find({ club: club._id })
      .populate('user', 'name avatar branch year email enrollmentNo phone')
      .sort({ isCoreMember: -1, joinedAt: -1 });

    const coreMembers = members.filter((m) => m.isCoreMember || ['Lead', 'Core Team', 'Coordinator'].includes(m.role));

    const events = await Event.find({
      clubName: { $regex: club.name.split(' ')[0], $options: 'i' },
    }).sort({ eventDate: -1 });

    return res.status(200).json({
      success: true,
      club,
      isMember,
      memberRole,
      myApplication,
      updates,
      members,
      coreMembers,
      events,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Toggle student self-join / leave club
const toggleMembership = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });

    const existing = await ClubMember.findOne({ club: club._id, user: req.user._id });
    if (existing) {
      await ClubMember.findByIdAndDelete(existing._id);
      club.membersCount = Math.max(0, (club.membersCount || 1) - 1);
      await club.save();

      await logActivity({
        actor: req.user,
        action: 'CLUB_LEFT',
        module: 'CLUB',
        targetModel: 'Club',
        targetId: club._id,
        summary: `${req.user.name} left ${club.name}`,
      });

      emitToClub(club._id, 'club:updated', { type: 'MEMBER_REMOVED', clubId: club._id });
      emitToUser(req.user._id, 'club:updated', { type: 'LEFT', clubId: club._id });

      return res.status(200).json({
        success: true,
        isMember: false,
        membersCount: club.membersCount,
        message: `Left ${club.name}`,
      });
    }

    await ClubMember.create({
      club: club._id,
      user: req.user._id,
      role: 'Member',
      designation: 'Member',
      department: req.user.branch,
      photo: req.user.avatar,
      contactPhone: req.user.phone,
    });
    club.membersCount = (club.membersCount || 0) + 1;
    await club.save();

    await createNotification({
      userId: req.user._id,
      title: `🚀 Joined ${club.name}`,
      message: `Your student profile now reflects active membership in ${club.name}.`,
      type: 'club',
      link: `/clubs/${club.slug || club._id}`,
    });

    await logActivity({
      actor: req.user,
      action: 'CLUB_JOINED',
      module: 'CLUB',
      targetModel: 'Club',
      targetId: club._id,
      summary: `${req.user.name} joined ${club.name}`,
    });

    emitToClub(club._id, 'club:updated', { type: 'MEMBER_ADDED', clubId: club._id });
    emitToUser(req.user._id, 'club:updated', { type: 'JOINED', clubId: club._id });

    return res.status(200).json({
      success: true,
      isMember: true,
      membersCount: club.membersCount,
      message: `Joined ${club.name}!`,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Search existing students by name or roll number to add to club
const searchStudentsForClub = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const filter = { role: 'student' };
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { enrollmentNo: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }
    const students = await User.find(filter)
      .select('name enrollmentNo email branch year phone avatar')
      .limit(20);
    return res.status(200).json({ success: true, students });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Club Leader adds existing student as Member / Core Member (auto-syncs Student Profile)
const addClubMember = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this club' });
    }

    const { userId, enrollmentNo, email, role = 'Member', designation = 'Club Member', isCoreMember = false, photo } = req.body;
    let student = null;
    if (userId) student = await User.findById(userId);
    else if (enrollmentNo) student = await User.findOne({ enrollmentNo: { $regex: `^${enrollmentNo.trim()}$`, $options: 'i' } });
    else if (email) student = await User.findOne({ email: email.trim().toLowerCase() });

    if (!student) {
      return res.status(404).json({ success: false, message: 'Existing college student account not found' });
    }

    const existing = await ClubMember.findOne({ club: club._id, user: student._id });
    if (existing) {
      return res.status(400).json({ success: false, message: `${student.name} is already a member of ${club.name}` });
    }

    const member = await ClubMember.create({
      club: club._id,
      user: student._id,
      role,
      isCoreMember: Boolean(isCoreMember || ['Lead', 'Core Team', 'Coordinator'].includes(role)),
      designation,
      department: student.branch,
      photo: photo || student.avatar,
      contactPhone: student.phone,
    });

    club.membersCount = (club.membersCount || 0) + 1;
    await club.save();

    await createNotification({
      userId: student._id,
      title: `🏆 Added to ${club.name}`,
      message: `You have been added as ${designation} in ${club.name}. View it on your Student Profile.`,
      type: 'club',
      link: '/profile',
    });

    await logActivity({
      actor: req.user,
      action: 'CLUB_MEMBER_ADDED',
      module: 'CLUB',
      targetModel: 'ClubMember',
      targetId: member._id,
      summary: `Added ${student.name} (${student.enrollmentNo}) to ${club.name} as ${designation}`,
    });

    emitToUser(student._id, 'club:updated', { type: 'MEMBER_ADDED', clubId: club._id });
    emitToClub(club._id, 'club:updated', { type: 'MEMBER_ADDED', clubId: club._id });

    const populated = await ClubMember.findById(member._id).populate('user', 'name email enrollmentNo branch year avatar phone');
    return res.status(201).json({ success: true, message: `${student.name} added to ${club.name}`, member: populated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update / Promote member to Core Team
const updateClubMember = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this club' });
    }

    const member = await ClubMember.findById(req.params.memberId).populate('user', 'name enrollmentNo');
    if (!member) return res.status(404).json({ success: false, message: 'Club member record not found' });

    const { role, isCoreMember, designation, department, photo, contactPhone } = req.body;
    if (role !== undefined) member.role = role;
    if (isCoreMember !== undefined) member.isCoreMember = Boolean(isCoreMember);
    if (designation !== undefined) member.designation = designation;
    if (department !== undefined) member.department = department;
    if (photo !== undefined) member.photo = photo;
    if (contactPhone !== undefined) member.contactPhone = contactPhone;
    await member.save();

    if (member.user?._id) {
      await createNotification({
        userId: member.user._id,
        title: `⭐ Club Role Updated (${club.name})`,
        message: `Your designation in ${club.name} is now: ${member.designation || member.role}.`,
        type: 'club',
        link: '/profile',
      });
      emitToUser(member.user._id, 'club:updated', { type: 'MEMBER_UPDATED', clubId: club._id });
    }

    await logActivity({
      actor: req.user,
      action: 'CLUB_MEMBER_UPDATED',
      module: 'CLUB',
      targetModel: 'ClubMember',
      targetId: member._id,
      summary: `Updated ${member.user?.name || 'Member'} in ${club.name} (${member.designation || member.role})`,
    });

    const refreshed = await ClubMember.findById(member._id).populate('user', 'name email enrollmentNo branch year avatar phone');
    return res.status(200).json({ success: true, message: 'Member details updated', member: refreshed });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Remove member from club
const removeClubMember = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this club' });
    }

    const member = await ClubMember.findByIdAndDelete(req.params.memberId).populate('user', 'name enrollmentNo');
    if (!member) return res.status(404).json({ success: false, message: 'Member not found' });

    club.membersCount = Math.max(0, (club.membersCount || 1) - 1);
    await club.save();

    if (member.user?._id) {
      await createNotification({
        userId: member.user._id,
        title: `Membership Ended · ${club.name}`,
        message: `You were removed from ${club.name} active roster.`,
        type: 'club',
        link: '/profile',
      });
      emitToUser(member.user._id, 'club:updated', { type: 'MEMBER_REMOVED', clubId: club._id });
    }

    await logActivity({
      actor: req.user,
      action: 'CLUB_MEMBER_REMOVED',
      module: 'CLUB',
      targetModel: 'ClubMember',
      targetId: member._id,
      summary: `Removed ${member.user?.name || 'Student'} from ${club.name}`,
    });

    return res.status(200).json({ success: true, message: 'Member removed cleanly' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update Club Details & Settings
const updateClubInfo = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this club' });
    }

    const allowedFields = ['name', 'tagline', 'description', 'category', 'logo', 'bannerImage', 'meetingSchedule', 'socials'];
    allowedFields.forEach((f) => {
      if (req.body[f] !== undefined) club[f] = req.body[f];
    });
    await club.save();

    await logActivity({
      actor: req.user,
      action: 'CLUB_INFO_UPDATED',
      module: 'CLUB',
      targetModel: 'Club',
      targetId: club._id,
      summary: `Updated profile details for ${club.name}`,
    });

    return res.status(200).json({ success: true, message: 'Club details updated', club });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update Club Recruitment Settings
const updateRecruitmentConfig = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const { recruitmentEnabled, recruitmentStartDate, recruitmentEndDate, recruitmentDescription, openPositions, recruitmentNotice } = req.body;
    if (recruitmentEnabled !== undefined) club.recruitmentEnabled = Boolean(recruitmentEnabled);
    if (recruitmentStartDate !== undefined) club.recruitmentStartDate = recruitmentStartDate ? new Date(recruitmentStartDate) : null;
    if (recruitmentEndDate !== undefined) club.recruitmentEndDate = recruitmentEndDate ? new Date(recruitmentEndDate) : null;
    if (recruitmentDescription !== undefined) club.recruitmentDescription = recruitmentDescription;
    if (recruitmentNotice !== undefined) club.recruitmentNotice = recruitmentNotice;
    if (Array.isArray(openPositions)) club.openPositions = openPositions;
    await club.save();

    if (club.recruitmentEnabled) {
      await AcademicCalendar.create({
        title: `${club.name} Recruitment Drive`,
        type: 'RECRUITMENT',
        date: club.recruitmentStartDate || new Date(),
        endDate: club.recruitmentEndDate || undefined,
        venue: 'Online Portal',
        description: club.recruitmentDescription,
        createdBy: req.user._id,
      });

      await notifyByFilter({
        filter: { activeStatus: true, role: 'student' },
        title: `🚀 ${club.name} Recruitment Now Open!`,
        message: `Positions open: ${(club.openPositions || []).join(', ')}. Apply directly from Clubs or your Student Profile.`,
        type: 'club',
        link: `/clubs/${club.slug || club._id}`,
      });
    }

    await logActivity({
      actor: req.user,
      action: club.recruitmentEnabled ? 'RECRUITMENT_OPENED' : 'RECRUITMENT_CLOSED',
      module: 'CLUB',
      targetModel: 'Club',
      targetId: club._id,
      summary: `${club.name} recruitment set to ${club.recruitmentEnabled ? 'OPEN' : 'CLOSED'}`,
    });

    emitGlobal('club:updated', { type: 'RECRUITMENT', club });

    return res.status(200).json({
      success: true,
      message: `Recruitment ${club.recruitmentEnabled ? 'opened and students notified' : 'closed'}`,
      club,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Student applies for Club Recruitment
const applyForRecruitment = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!club.recruitmentEnabled) {
      return res.status(400).json({ success: false, message: 'Recruitment is currently closed for this club' });
    }

    const existingPending = await RecruitmentApplication.findOne({
      club: club._id,
      student: req.user._id,
      status: 'PENDING',
    });
    if (existingPending) {
      return res.status(400).json({ success: false, message: 'You already have a pending application for this club' });
    }

    const { position, statement, skills, portfolioUrl } = req.body;
    const app = await RecruitmentApplication.create({
      club: club._id,
      student: req.user._id,
      position: position || (club.openPositions?.[0] || 'Member'),
      statement: statement || 'Interested in contributing to club initiatives.',
      skills: skills || '',
      portfolioUrl: portfolioUrl || '',
      status: 'PENDING',
    });

    if (club.coordinator) {
      await createNotification({
        userId: club.coordinator,
        title: `📝 New Recruitment Application (${club.name})`,
        message: `${req.user.name} (${req.user.enrollmentNo}) applied for ${app.position}.`,
        type: 'club',
        link: '/club/recruitment',
      });
    }

    await logActivity({
      actor: req.user,
      action: 'RECRUITMENT_APPLIED',
      module: 'CLUB',
      targetModel: 'RecruitmentApplication',
      targetId: app._id,
      summary: `${req.user.name} applied to ${club.name} (${app.position})`,
    });

    emitToClub(club._id, 'club:updated', { type: 'NEW_APPLICATION', clubId: club._id });

    return res.status(201).json({ success: true, message: 'Application submitted!', application: app });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Club Leader gets Recruitment Applications
const getRecruitmentApplications = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const applications = await RecruitmentApplication.find({ club: club._id })
      .populate('student', 'name email enrollmentNo branch year phone avatar')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, applications });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Club Leader Accepts/Rejects Student Application
const reviewRecruitmentApplication = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const { status, reviewNote } = req.body;
    const app = await RecruitmentApplication.findById(req.params.appId).populate('student', 'name enrollmentNo branch avatar phone');
    if (!app) return res.status(404).json({ success: false, message: 'Application not found' });

    app.status = status;
    app.reviewNote = reviewNote || '';
    app.reviewedBy = req.user._id;
    app.reviewedAt = new Date();
    await app.save();

    if (status === 'ACCEPTED' && app.student) {
      const existsMember = await ClubMember.findOne({ club: club._id, user: app.student._id });
      if (!existsMember) {
        await ClubMember.create({
          club: club._id,
          user: app.student._id,
          role: 'Member',
          designation: app.position || 'Member',
          department: app.student.branch,
          photo: app.student.avatar,
          contactPhone: app.student.phone,
        });
        club.membersCount = (club.membersCount || 0) + 1;
        await club.save();
      }
    }

    await createNotification({
      userId: app.student._id,
      title: status === 'ACCEPTED' ? `🎉 Accepted to ${club.name}!` : `Application Update · ${club.name}`,
      message:
        status === 'ACCEPTED'
          ? `Congratulations! You have been selected for ${app.position} in ${club.name}.`
          : `Your recruitment application for ${club.name} was marked as ${status}. ${reviewNote || ''}`,
      type: 'club',
      link: '/profile',
    });

    await logActivity({
      actor: req.user,
      action: `RECRUITMENT_${status}`,
      module: 'CLUB',
      targetModel: 'RecruitmentApplication',
      targetId: app._id,
      summary: `${status} ${app.student?.name} for ${club.name} (${app.position})`,
    });

    emitToUser(app.student._id, 'club:updated', { type: 'APPLICATION_REVIEWED', clubId: club._id, status });

    return res.status(200).json({ success: true, message: `Application ${status}`, application: app });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Club Leader creates targeted Club Update (ALL_STUDENTS | CLUB_MEMBERS | CORE_MEMBERS)
const createClubUpdate = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized to publish for this club' });
    }

    const { title, description, image, attachmentUrl, targetAudience = 'ALL_STUDENTS', expiryDays = 60 } = req.body;
    const expiresAt = new Date(Date.now() + Number(expiryDays) * 24 * 60 * 60 * 1000);

    const update = await Update.create({
      title,
      content: description,
      description,
      authorName: req.user.name,
      organizationName: club.name,
      club: club._id,
      category: 'EVENT',
      image: image || club.bannerImage,
      attachmentUrl: attachmentUrl || '',
      targetAudience,
      createdBy: req.user._id,
      expiresAt,
    });

    // Target notifications accurately by selected audience
    if (targetAudience === 'ALL_STUDENTS') {
      await notifyByFilter({
        filter: { activeStatus: true, role: 'student' },
        title: `📢 ${club.name}: ${title}`,
        message: description.slice(0, 120),
        type: 'club',
        link: `/clubs/${club.slug || club._id}`,
      });
    } else if (targetAudience === 'CLUB_MEMBERS') {
      const members = await ClubMember.find({ club: club._id }).select('user');
      await notifyUsers({
        userIds: members.map((m) => m.user),
        title: `🔔 Members Only (${club.name}): ${title}`,
        message: description.slice(0, 120),
        type: 'club',
        link: `/clubs/${club.slug || club._id}`,
      });
    } else if (targetAudience === 'CORE_MEMBERS') {
      const core = await ClubMember.find({
        club: club._id,
        $or: [{ isCoreMember: true }, { role: { $in: ['Lead', 'Core Team', 'Coordinator'] } }],
      }).select('user');
      await notifyUsers({
        userIds: core.map((m) => m.user),
        title: `🛡️ Core Team (${club.name}): ${title}`,
        message: description.slice(0, 120),
        type: 'club',
        link: `/clubs/${club.slug || club._id}`,
      });
    }

    await logActivity({
      actor: req.user,
      action: 'CLUB_UPDATE_PUBLISHED',
      module: 'CLUB',
      targetModel: 'Update',
      targetId: update._id,
      summary: `Published club update '${title}' for audience ${targetAudience}`,
    });

    emitToClub(club._id, 'club:updated', { type: 'NEW_UPDATE', update });

    return res.status(201).json({ success: true, message: `Club update published to ${targetAudience}`, update });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Club Leader Event Proposals (submit to Super Admin) & Events + Participant Lists
const getClubProposalsAndEvents = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const proposals = await EventProposal.find({ club: club._id }).sort({ createdAt: -1 });
    const events = await Event.find({
      clubName: { $regex: club.name.split(' ')[0], $options: 'i' },
    }).sort({ eventDate: -1 });

    // Attach participants to each club event
    const eventsWithParticipants = await Promise.all(
      events.map(async (ev) => {
        const regs = await EventRegistration.find({ event: ev._id }).populate('user', 'name enrollmentNo email branch year');
        return { ...ev.toObject(), participants: regs };
      })
    );

    return res.status(200).json({
      success: true,
      proposals,
      events: eventsWithParticipants,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createClubProposal = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const proposal = await EventProposal.create({
      ...req.body,
      club: club._id,
      submittedBy: req.user._id,
      status: req.body.status === 'DRAFT' ? 'DRAFT' : 'SUBMITTED',
    });

    if (proposal.status === 'SUBMITTED') {
      await notifyByFilter({
        filter: { role: 'super_admin', activeStatus: true },
        title: `📋 Event Proposal Submitted (${club.name})`,
        message: `${club.name} submitted '${proposal.title}' for ${new Date(proposal.proposedDate).toLocaleDateString('en-GB')}.`,
        type: 'event',
        link: '/super-admin/clubs',
      });
    }

    await logActivity({
      actor: req.user,
      action: 'EVENT_PROPOSAL_SUBMITTED',
      module: 'CLUB',
      targetModel: 'EventProposal',
      targetId: proposal._id,
      summary: `${club.name} ${proposal.status === 'DRAFT' ? 'saved draft' : 'submitted'} proposal '${proposal.title}'`,
    });

    emitToRole('super_admin', 'proposal:updated', proposal);

    return res.status(201).json({ success: true, message: `Event proposal ${proposal.status.toLowerCase()}`, proposal });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Sub-Admin management preserved
const addSubAdmin = async (req, res) => {
  try {
    const { email, permissions = {} } = req.body;
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No registered user found with this campus email.' });
    }

    user.role = 'club_sub_admin';
    user.clubId = club._id;
    user.clubName = club.name;
    user.subAdminPermissions = {
      canManageMembers: permissions.canManageMembers !== undefined ? permissions.canManageMembers : true,
      canManageUpdates: permissions.canManageUpdates !== undefined ? permissions.canManageUpdates : true,
      canManageClubInfo: permissions.canManageClubInfo !== undefined ? permissions.canManageClubInfo : false,
      canViewReports: permissions.canViewReports !== undefined ? permissions.canViewReports : true,
    };
    await user.save();

    if (!club.subAdmins) club.subAdmins = [];
    const exists = club.subAdmins.some((s) => s.user?.toString() === user._id.toString());
    if (!exists) {
      club.subAdmins.push({
        user: user._id,
        name: user.name,
        email: user.email,
        permissions: user.subAdminPermissions,
      });
      await club.save();
    }

    await createNotification({
      userId: user._id,
      title: '🛡️ Club Sub-Admin Appointed',
      message: `You have been authorized as Sub-Admin for ${club.name}.`,
      type: 'club',
      link: '/club/dashboard',
    });

    return res.status(201).json({
      success: true,
      message: `Authorized ${user.name} as Sub-Admin for ${club.name}`,
      subAdmins: club.subAdmins,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const removeSubAdmin = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: 'Club not found' });

    const subAdminUserId = req.params.subAdminId;
    club.subAdmins = club.subAdmins.filter(
      (s) => s._id.toString() !== subAdminUserId && s.user?.toString() !== subAdminUserId
    );
    await club.save();

    await User.findByIdAndUpdate(subAdminUserId, {
      role: 'student',
      $unset: { clubId: 1, clubName: 1, subAdminPermissions: 1 },
    });

    return res.status(200).json({
      success: true,
      message: 'Sub-Admin access revoked successfully',
      subAdmins: club.subAdmins,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateSubAdminPermissions = async (req, res) => {
  try {
    const { permissions } = req.body;
    const user = await User.findById(req.params.subAdminId);
    if (!user) return res.status(404).json({ success: false, message: 'Sub-admin user not found' });

    user.subAdminPermissions = { ...user.subAdminPermissions, ...permissions };
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Permissions updated for sub-admin',
      permissions: user.subAdminPermissions,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getClubMembers = async (req, res) => {
  try {
    const members = await ClubMember.find({ club: req.params.id })
      .populate('user', 'name email enrollmentNo branch year avatar phone')
      .sort({ isCoreMember: -1, joinedAt: -1 });
    return res.status(200).json({ success: true, count: members.length, members });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getClubs,
  getMyMemberships,
  getClubById,
  toggleMembership,
  searchStudentsForClub,
  addClubMember,
  updateClubMember,
  removeClubMember,
  updateClubInfo,
  updateRecruitmentConfig,
  applyForRecruitment,
  getRecruitmentApplications,
  reviewRecruitmentApplication,
  createClubUpdate,
  getClubProposalsAndEvents,
  createClubProposal,
  addSubAdmin,
  removeSubAdmin,
  updateSubAdminPermissions,
  getClubMembers,
};
