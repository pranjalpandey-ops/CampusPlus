const Book = require('../models/Book');
const LibraryTransaction = require('../models/LibraryTransaction');
const LibrarySetting = require('../models/LibrarySetting');
const LibraryFine = require('../models/LibraryFine');
const Journal = require('../models/Journal');
const StudyPodBooking = require('../models/StudyPodBooking');
const AcademicCalendar = require('../models/AcademicCalendar');
const User = require('../models/User');
const { createNotification, notifyAll } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');
const { emitToUser, emitToRole, emitGlobal } = require('../services/realtimeService');
const { cacheWrap, cacheInvalidatePrefix } = require('../services/cacheService');
const { indexDocument, removeDocument } = require('../services/elasticsearchService');
const { parsePagination } = require('../utils/pagination');

const invalidateLibraryCaches = () =>
  Promise.all([
    cacheInvalidatePrefix('cache:library:'),
    cacheInvalidatePrefix('cache:admin:'),
  ]);

// @desc   Get all library books with filters
// @route  GET /api/books
const getBooks = async (req, res) => {
  try {
    const { search, category, status, includeArchived } = req.query;
    const { hasPaginationParam, page, limit, skip } = parsePagination(req.query, { defaultLimit: 50, maxLimit: 200 });
    const query = {};

    if (includeArchived !== 'true') {
      query.archived = { $ne: true };
    }

    if (category && category !== 'All' && category !== 'All Resources') {
      query.category = { $regex: category, $options: 'i' };
    }

    if (status === 'available') {
      query.availableCopies = { $gt: 0 };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { bookId: { $regex: search, $options: 'i' } },
        { isbn: { $regex: search, $options: 'i' } },
      ];
    }

    const fetchPayload = async () => {
      const librarySettings =
        (await LibrarySetting.findOne().lean()) ||
        (await LibrarySetting.create({
          openTime: '08:00 AM',
          closeTime: '10:00 PM',
          weekendTimings: '09:00 AM - 06:00 PM',
          statusMessage: 'Regular Semester Hours Active',
        }));

      if (hasPaginationParam) {
        const [books, total] = await Promise.all([
          Book.find(query).sort({ title: 1 }).skip(skip).limit(limit).lean(),
          Book.countDocuments(query),
        ]);
        return {
          books,
          librarySettings,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
          },
        };
      }

      const books = await Book.find(query).sort({ title: 1 }).lean();
      return { books, librarySettings };
    };

    const cacheKey = search
      ? null
      : `cache:library:books:${category || 'all'}:${status || 'all'}:${includeArchived || 'false'}:${hasPaginationParam ? `${page}:${limit}` : 'all'}`;

    const data = cacheKey
      ? (await cacheWrap(cacheKey, 30, fetchPayload)).data
      : await fetchPayload();

    return res.status(200).json({
      success: true,
      count: data.books.length,
      books: data.books,
      librarySettings: data.librarySettings,
      ...(data.pagination ? { pagination: data.pagination } : {}),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get student's/teacher's issued books, fines, stats, and history
// @route  GET /api/library/my-books
const getMyLibrary = async (req, res) => {
  try {
    const librarySettings =
      (await LibrarySetting.findOne()) || {
        openTime: '08:00 AM',
        closeTime: '10:00 PM',
        weekendTimings: '09:00 AM - 06:00 PM',
        statusMessage: 'Regular Semester Hours Active',
        finePerDay: 10,
      };
    const fineRate = librarySettings.finePerDay || 10;

    const activeTransactions = await LibraryTransaction.find({
      user: req.user._id,
      status: { $in: ['ISSUED', 'OVERDUE'] },
    })
      .populate('book')
      .sort({ dueDate: 1 });

    const pastTransactions = await LibraryTransaction.find({
      user: req.user._id,
      status: 'RETURNED',
    })
      .populate('book')
      .sort({ returnDate: -1 })
      .limit(20);

    const fineRecords = await LibraryFine.find({ user: req.user._id })
      .populate('book', 'title bookId')
      .sort({ createdAt: -1 });

    const now = new Date();
    let dueSoonCount = 0;
    let overdueCount = 0;
    let accruedOverdueFine = 0;

    const formattedActive = activeTransactions.map((tx) => {
      const due = new Date(tx.dueDate);
      const diffTime = due - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const totalIssueDuration = due - new Date(tx.issueDate);
      const elapsed = now - new Date(tx.issueDate);
      const progressPercent = Math.min(100, Math.max(0, Math.round((elapsed / (totalIssueDuration || 1)) * 100)));

      if (diffDays <= 0) {
        overdueCount++;
        accruedOverdueFine += Math.abs(diffDays) * fineRate;
      } else if (diffDays <= 7) {
        dueSoonCount++;
      }

      return {
        _id: tx._id,
        book: tx.book,
        issueDate: tx.issueDate,
        dueDate: tx.dueDate,
        remainingDays: diffDays,
        progressPercent,
        renewalsCount: tx.renewalsCount,
        qrToken: tx.qrToken,
        status: diffDays < 0 ? 'OVERDUE' : 'ACTIVE',
        fine: diffDays < 0 ? Math.abs(diffDays) * fineRate : 0,
      };
    });

    const pendingRecordedFines = fineRecords
      .filter((f) => f.status === 'PENDING')
      .reduce((sum, f) => sum + (f.amount || 0), 0);

    return res.status(200).json({
      success: true,
      stats: {
        booksIssued: activeTransactions.length,
        dueSoon: dueSoonCount,
        overdue: overdueCount,
        fine: accruedOverdueFine + pendingRecordedFines,
        pendingRecordedFines,
        maxQuota: 5,
      },
      activeBooks: formattedActive,
      pastBooks: pastTransactions,
      fines: fineRecords,
      librarySettings,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Lookup book by Book ID / QR / ISBN and student by Roll No / Email
// @route  GET /api/library/admin/lookup
const lookupBookAndStudent = async (req, res) => {
  try {
    const { bookQuery, studentQuery } = req.query;
    let book = null;
    let student = null;
    let activeTransaction = null;

    if (bookQuery) {
      const q = bookQuery.trim().replace(/^CAMPUSPLUS:BOOK:/i, '');
      const orConds = [
        { bookId: { $regex: `^${q}$`, $options: 'i' } },
        { isbn: { $regex: `^${q}$`, $options: 'i' } },
        { qrCodeValue: bookQuery.trim() },
        { callNumber: { $regex: `^${q}$`, $options: 'i' } },
        { title: { $regex: q, $options: 'i' } },
      ];
      if (/^[0-9a-fA-F]{24}$/.test(q)) {
        orConds.unshift({ _id: q });
      }
      book = await Book.findOne({ $or: orConds });
      if (book) {
        activeTransaction = await LibraryTransaction.findOne({
          book: book._id,
          status: { $in: ['ISSUED', 'OVERDUE'] },
        }).populate('user', 'name email enrollmentNo branch year');
      }
    }

    if (studentQuery) {
      const sq = studentQuery.trim().replace(/^CAMPUSPLUS:STUDENT:/i, '');
      const orConds = [
        { enrollmentNo: { $regex: sq, $options: 'i' } },
        { email: sq.toLowerCase() },
        { name: { $regex: sq, $options: 'i' } },
        { quickPassId: { $regex: `^${sq}$`, $options: 'i' } },
      ];
      if (/^[0-9a-fA-F]{24}$/.test(sq)) {
        orConds.unshift({ _id: sq });
      }
      student = await User.findOne({ $or: orConds }).select('name email enrollmentNo branch year phone avatar role quickPassId');
    }

    return res.status(200).json({
      success: true,
      book,
      student,
      activeTransaction,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get comprehensive Librarian Master Records
// @route  GET /api/library/admin/records
const getLibrarianRecords = async (req, res) => {
  try {
    let librarySettings = await LibrarySetting.findOne();
    if (!librarySettings) {
      librarySettings = await LibrarySetting.create({
        openTime: '08:00 AM',
        closeTime: '10:00 PM',
        weekendTimings: '09:00 AM - 06:00 PM',
        statusMessage: 'Regular Semester Hours Active',
      });
    }
    const fineRate = librarySettings.finePerDay || 10;

    const activeLoansRaw = await LibraryTransaction.find({ status: { $in: ['ISSUED', 'OVERDUE'] } })
      .populate('user', 'name email enrollmentNo phone branch year')
      .populate('book')
      .sort({ dueDate: 1 });

    const pastLoans = await LibraryTransaction.find({ status: 'RETURNED' })
      .populate('user', 'name email enrollmentNo branch year')
      .populate('book')
      .sort({ returnDate: -1 })
      .limit(100);

    const fines = await LibraryFine.find()
      .populate('user', 'name email enrollmentNo branch')
      .populate('book', 'title bookId')
      .sort({ createdAt: -1 });

    const now = new Date();
    const formattedActive = [];
    const overdueStudents = [];
    const borrowerIds = new Set();

    activeLoansRaw.forEach((tx) => {
      if (tx.user?._id) borrowerIds.add(tx.user._id.toString());
      const due = new Date(tx.dueDate);
      const diffTime = due - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const fine = diffDays < 0 ? Math.abs(diffDays) * fineRate : 0;
      const derivedStatus = diffDays < 0 ? 'Overdue' : diffDays <= 3 ? 'Due Soon' : 'Issued';

      const record = {
        _id: tx._id,
        user: tx.user,
        student: tx.user,
        book: tx.book,
        issueDate: tx.issueDate,
        dueDate: tx.dueDate,
        status: tx.status,
        derivedStatus,
        daysRemaining: diffDays,
        remainingDays: diffDays,
        fine,
        isOverdue: diffDays < 0,
        renewalsCount: tx.renewalsCount,
        qrToken: tx.qrToken,
      };

      formattedActive.push(record);

      if (diffDays < 0) {
        overdueStudents.push(record);
      }
    });

    const allBooks = await Book.find().sort({ title: 1 });
    const activeBooks = allBooks.filter((b) => !b.archived);
    const totalCopiesCount = activeBooks.reduce((acc, b) => acc + (b.totalCopies || 0), 0);
    const totalAvailableCopies = activeBooks.reduce((acc, b) => acc + (b.availableCopies || 0), 0);

    const journals = await Journal.find()
      .populate('currentHolder', 'name enrollmentNo email')
      .sort({ publicationYear: -1 });

    const availableJournals = journals.filter((j) => j.isAvailable !== false).length;
    const collectedFines = fines.filter((f) => f.status === 'PAID').reduce((s, f) => s + (f.amount || 0), 0);
    const pendingFines = fines.filter((f) => f.status === 'PENDING').reduce((s, f) => s + (f.amount || 0), 0);

    // Real circulation & transaction feed from all LibraryTransaction documents
    const allTransactions = await LibraryTransaction.find()
      .populate('user', 'name enrollmentNo email branch')
      .populate('book', 'title bookId author category section')
      .sort({ updatedAt: -1 });

    // 1. Subject-wise Book Issue Analytics (CSE, ECE, Mechanical, Mathematics, Physics + other available subjects)
    const normalizeSubject = (raw) => {
      if (!raw) return 'Other';
      const val = String(raw).trim();
      const lower = val.toLowerCase();
      if (lower.includes('computer') || lower === 'cse' || lower.includes('software') || lower.includes('ai')) return 'CSE';
      if (lower.includes('electronic') || lower === 'ece' || lower.includes('communication') || lower.includes('vlsi')) return 'ECE';
      if (lower.includes('mechanical') || lower === 'mech' || lower === 'engineering') return 'Mechanical';
      if (lower.includes('math')) return 'Mathematics';
      if (lower.includes('physic')) return 'Physics';
      return val;
    };

    const subjectBuckets = new Map([
      ['CSE', { subject: 'CSE', issuedCount: 0 }],
      ['ECE', { subject: 'ECE', issuedCount: 0 }],
      ['Mechanical', { subject: 'Mechanical', issuedCount: 0 }],
      ['Mathematics', { subject: 'Mathematics', issuedCount: 0 }],
      ['Physics', { subject: 'Physics', issuedCount: 0 }],
    ]);

    // Ensure other catalog categories also appear in the chart
    activeBooks.forEach((b) => {
      const subj = normalizeSubject(b.category || b.section);
      if (!subjectBuckets.has(subj)) {
        subjectBuckets.set(subj, { subject: subj, issuedCount: 0 });
      }
    });

    allTransactions.forEach((tx) => {
      const rawCat = tx.book?.category || tx.book?.section || tx.user?.branch;
      const subj = normalizeSubject(rawCat);
      if (!subjectBuckets.has(subj)) {
        subjectBuckets.set(subj, { subject: subj, issuedCount: 0 });
      }
      subjectBuckets.get(subj).issuedCount += 1;
    });

    const subjectWiseIssues = Array.from(subjectBuckets.values());

    // 2. Total Fine Collected Analytics (Monthly & Yearly in INR — strictly PAID fines only)
    const paidFinesList = fines.filter((f) => f.status === 'PAID' && (f.amount || 0) > 0);
    // Avoid double counting if transaction already created a LibraryFine record
    const finedTxIds = new Set(fines.map((f) => f.transaction?.toString()).filter(Boolean));
    const paidTxFallback = allTransactions.filter(
      (t) => t.finePaid === true && (t.fineAmount || 0) > 0 && !finedTxIds.has(t._id.toString())
    );

    const fineEntries = [
      ...paidFinesList.map((f) => ({
        amount: f.amount || 0,
        date: new Date(f.paidAt || f.updatedAt || f.createdAt),
      })),
      ...paidTxFallback.map((t) => ({
        amount: t.fineAmount || 0,
        date: new Date(t.returnDate || t.updatedAt || t.createdAt),
      })),
    ];

    const fineMonthly = [];
    for (let m = 11; m >= 0; m--) {
      const ref = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const start = new Date(ref.getFullYear(), ref.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0, 23, 59, 59, 999);
      const amount = fineEntries
        .filter((fe) => fe.date >= start && fe.date <= end)
        .reduce((sum, fe) => sum + fe.amount, 0);
      fineMonthly.push({
        label: start.toLocaleDateString('en-US', { month: 'short' }),
        fullLabel: start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        collected: amount,
      });
    }

    const currentYr = now.getFullYear();
    const fineYearly = [];
    for (let y = currentYr - 3; y <= currentYr; y++) {
      const start = new Date(y, 0, 1, 0, 0, 0, 0);
      const end = new Date(y, 11, 31, 23, 59, 59, 999);
      const amount = fineEntries
        .filter((fe) => fe.date >= start && fe.date <= end)
        .reduce((sum, fe) => sum + fe.amount, 0);
      fineYearly.push({
        label: String(y),
        fullLabel: `Year ${y}`,
        collected: amount,
      });
    }

    const totalCollectedFineINR = fineEntries.reduce((sum, fe) => sum + fe.amount, 0);

    // 3. Category Distribution aggregated from live Book collection
    const catMap = {};
    activeBooks.forEach((b) => {
      const cat = b.category || b.section || 'General';
      if (!catMap[cat]) {
        catMap[cat] = { category: cat, count: 0, titles: 0 };
      }
      catMap[cat].count += b.totalCopies || 1;
      catMap[cat].titles += 1;
    });
    const categoryDistribution = Object.values(catMap)
      .map((c) => ({
        ...c,
        percentage: totalCopiesCount > 0 ? Number(((c.count / totalCopiesCount) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // Recent Transactions feed (both active & returned sorted by latest timestamp)
    const recentTransactions = allTransactions.slice(0, 10).map((t) => {
      const isReturned = t.status === 'RETURNED';
      const due = new Date(t.dueDate);
      const isOverdue = !isReturned && due < now;
      return {
        _id: t._id,
        user: t.user,
        book: t.book,
        transactionType: isReturned ? 'Return' : 'Issue',
        date: isReturned ? t.returnDate || t.updatedAt : t.issueDate || t.createdAt,
        dueDate: t.dueDate,
        status: isReturned ? 'Returned' : isOverdue ? 'Overdue' : 'Issued',
      };
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalBooksInCatalog: activeBooks.length,
        totalCopiesCount,
        totalAvailableCopies,
        totalIssued: activeLoansRaw.length,
        overdueCount: overdueStudents.length,
        activeBorrowersCount: borrowerIds.size,
        totalJournals: journals.length,
        availableJournals,
        collectedFines: totalCollectedFineINR,
        pendingFines,
      },
      subjectWiseIssues,
      fineAnalytics: {
        monthly: fineMonthly,
        yearly: fineYearly,
        totalCollected: totalCollectedFineINR,
      },
      categoryDistribution,
      recentTransactions,
      activeLoans: formattedActive,
      pastLoans,
      issuedRecords: formattedActive,
      overdueRecords: overdueStudents,
      fines,
      booksCatalog: allBooks,
      journals,
      librarySettings,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Set Library Timings / Holidays & Sync Calendar
// @route  PUT /api/library/admin/timings
const updateLibraryTimings = async (req, res) => {
  try {
    const {
      openTime,
      closeTime,
      weekendTimings,
      examPeriodTimings,
      finePerDay,
      maxBorrowDays,
      holidays,
      statusMessage,
      broadcastNotice,
    } = req.body;

    let settings = await LibrarySetting.findOne();
    if (!settings) {
      settings = new LibrarySetting();
    }

    if (openTime) settings.openTime = openTime;
    if (closeTime) settings.closeTime = closeTime;
    if (weekendTimings) settings.weekendTimings = weekendTimings;
    if (examPeriodTimings) settings.examPeriodTimings = examPeriodTimings;
    if (finePerDay !== undefined) settings.finePerDay = Number(finePerDay);
    if (maxBorrowDays !== undefined) settings.maxBorrowDays = Number(maxBorrowDays);
    if (Array.isArray(holidays)) settings.holidays = holidays;
    if (statusMessage) settings.statusMessage = statusMessage;
    settings.lastUpdatedBy = req.user._id;
    await settings.save();

    await AcademicCalendar.create({
      title: `Library Hours Update (${settings.openTime} - ${settings.closeTime})`,
      type: 'LIBRARY_SCHEDULE',
      date: new Date(),
      startTime: settings.openTime,
      endTime: settings.closeTime,
      venue: 'Central Library',
      description: settings.statusMessage,
      createdBy: req.user._id,
    });

    const broadcastMsg =
      broadcastNotice ||
      `Library operational hours updated: ${settings.openTime} - ${settings.closeTime}. ${settings.statusMessage}`;

    await notifyAll({
      title: '📚 Library Operational Timings Update',
      message: broadcastMsg,
      type: 'library',
      link: '/library',
    });

    await logActivity({
      actor: req.user,
      action: 'LIBRARY_TIMINGS_UPDATED',
      module: 'LIBRARY',
      targetModel: 'LibrarySetting',
      targetId: settings._id,
      summary: `Updated library hours (${settings.openTime} - ${settings.closeTime}) and notified students.`,
    });

    emitGlobal('library:updated', { type: 'TIMINGS', settings });
    await invalidateLibraryCaches();

    return res.status(200).json({
      success: true,
      message: 'Library timings updated and notification broadcasted to all students!',
      settings,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Journals CRUD & Circulation
const getJournals = async (req, res) => {
  try {
    const journals = await Journal.find()
      .populate('currentHolder', 'name enrollmentNo email branch')
      .sort({ publicationYear: -1 });
    return res.status(200).json({ success: true, journals });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const createJournal = async (req, res) => {
  try {
    const journal = await Journal.create(req.body);
    await logActivity({
      actor: req.user,
      action: 'JOURNAL_CREATED',
      module: 'LIBRARY',
      targetModel: 'Journal',
      targetId: journal._id,
      summary: `Added journal: ${journal.title}`,
    });
    return res.status(201).json({ success: true, message: 'Research journal recorded', journal });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const issueJournal = async (req, res) => {
  try {
    const { enrollmentNo, email, userId, days = 7 } = req.body;
    const journal = await Journal.findById(req.params.id);
    if (!journal) return res.status(404).json({ success: false, message: 'Journal not found' });
    if (!journal.isAvailable) {
      return res.status(400).json({ success: false, message: 'Journal is currently issued out' });
    }

    let borrower = null;
    if (userId) borrower = await User.findById(userId);
    else if (enrollmentNo) borrower = await User.findOne({ enrollmentNo: { $regex: `^${enrollmentNo.trim()}$`, $options: 'i' } });
    else if (email) borrower = await User.findOne({ email: email.trim().toLowerCase() });

    if (!borrower) {
      return res.status(404).json({ success: false, message: 'Borrower student/faculty account not found' });
    }

    const issueDate = new Date();
    const dueDate = new Date(issueDate.getTime() + Number(days) * 24 * 60 * 60 * 1000);

    journal.isAvailable = false;
    journal.currentHolder = borrower._id;
    journal.issuedAt = issueDate;
    journal.dueDate = dueDate;
    journal.issuedCount = (journal.issuedCount || 0) + 1;
    journal.circulationHistory.push({
      user: borrower._id,
      borrowerName: borrower.name,
      borrowerRollNo: borrower.enrollmentNo,
      issueDate,
      status: 'ISSUED',
    });
    await journal.save();

    await createNotification({
      userId: borrower._id,
      title: '📰 Journal Issued',
      message: `Research journal '${journal.title}' issued. Due back: ${dueDate.toLocaleDateString('en-GB')}.`,
      type: 'library',
      link: '/library',
    });

    await logActivity({
      actor: req.user,
      action: 'JOURNAL_ISSUED',
      module: 'LIBRARY',
      targetModel: 'Journal',
      targetId: journal._id,
      summary: `Issued journal '${journal.title}' to ${borrower.name} (${borrower.enrollmentNo})`,
    });

    return res.status(200).json({ success: true, message: `Journal issued to ${borrower.name}`, journal });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const returnJournal = async (req, res) => {
  try {
    const journal = await Journal.findById(req.params.id);
    if (!journal) return res.status(404).json({ success: false, message: 'Journal not found' });

    const prevHolder = journal.currentHolder;
    journal.isAvailable = true;
    journal.currentHolder = null;
    journal.issuedAt = null;
    journal.dueDate = null;
    const openEntry = [...(journal.circulationHistory || [])].reverse().find((h) => h.status === 'ISSUED');
    if (openEntry) {
      openEntry.returnDate = new Date();
      openEntry.status = 'RETURNED';
    }
    await journal.save();

    if (prevHolder) {
      await createNotification({
        userId: prevHolder,
        title: '✅ Journal Returned',
        message: `Research journal '${journal.title}' has been checked back in cleanly.`,
        type: 'library',
        link: '/library',
      });
    }

    await logActivity({
      actor: req.user,
      action: 'JOURNAL_RETURNED',
      module: 'LIBRARY',
      targetModel: 'Journal',
      targetId: journal._id,
      summary: `Returned journal '${journal.title}'`,
    });

    return res.status(200).json({ success: true, message: 'Journal returned cleanly', journal });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteJournal = async (req, res) => {
  try {
    await Journal.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Journal record removed' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Issue book (supports bookId/_id/bookCode + userId/enrollmentNo/studentEmail)
// @route  POST /api/library/issue
const issueBook = async (req, res) => {
  try {
    const { bookId, bookCode, userId, enrollmentNo, studentEmail, days = 14, customDueDate } = req.body;

    let book = null;
    if (bookId && /^[0-9a-fA-F]{24}$/.test(String(bookId))) {
      book = await Book.findById(bookId);
    }
    if (!book && (bookCode || bookId)) {
      const code = String(bookCode || bookId).trim();
      book = await Book.findOne({
        $or: [
          { bookId: { $regex: `^${code}$`, $options: 'i' } },
          { isbn: { $regex: `^${code}$`, $options: 'i' } },
          { qrCodeValue: code },
        ],
      });
    }
    if (!book) return res.status(404).json({ success: false, message: 'Book not found in catalog' });
    if (book.archived) return res.status(400).json({ success: false, message: 'Book is archived and cannot be issued' });
    if (book.availableCopies <= 0) {
      return res.status(400).json({ success: false, message: 'No available copies left right now' });
    }

    let borrower = null;
    if (userId) {
      borrower = await User.findById(userId);
    } else if (enrollmentNo) {
      borrower = await User.findOne({ enrollmentNo: { $regex: `^${enrollmentNo.trim()}$`, $options: 'i' } });
    } else if (studentEmail) {
      borrower = await User.findOne({ email: studentEmail.trim().toLowerCase() });
    } else {
      borrower = await User.findById(req.user._id);
    }

    if (!borrower) {
      return res.status(404).json({ success: false, message: 'Student / Borrower account not found' });
    }

    const currentIssued = await LibraryTransaction.countDocuments({
      user: borrower._id,
      status: { $in: ['ISSUED', 'OVERDUE'] },
    });

    if (currentIssued >= 5) {
      return res.status(400).json({ success: false, message: 'Maximum borrowing quota (5 books) reached for this user' });
    }

    const dueDate = customDueDate ? new Date(customDueDate) : new Date(Date.now() + Number(days) * 24 * 60 * 60 * 1000);

    // Atomic copy decrement prevents overselling/race conditions across concurrent librarian desks
    const updatedBook = await Book.findOneAndUpdate(
      { _id: book._id, availableCopies: { $gt: 0 }, archived: { $ne: true } },
      {
        $inc: { availableCopies: -1, issuedCopies: 1 },
        $push: {
          inventoryHistory: {
            action: 'BOOK_ISSUED',
            delta: -1,
            note: `Issued to ${borrower.name} (${borrower.enrollmentNo})`,
            updatedByName: req.user.name,
            updatedByEmail: req.user.email,
          },
        },
      },
      { new: true }
    );

    if (!updatedBook) {
      return res.status(409).json({ success: false, message: 'No available copies left right now' });
    }

    const transaction = await LibraryTransaction.create({
      user: borrower._id,
      book: updatedBook._id,
      dueDate,
      status: 'ISSUED',
      issuedBy: req.user._id,
    });

    await createNotification({
      userId: borrower._id,
      title: '📚 Book Issued Successfully',
      message: `'${book.title}' (${book.bookId || 'Catalog'}) issued. Due: ${dueDate.toLocaleDateString('en-GB')}. Shelf: ${book.shelfLocation}`,
      type: 'library',
      link: '/library',
    });

    await logActivity({
      actor: req.user,
      action: 'BOOK_ISSUED',
      module: 'LIBRARY',
      targetModel: 'LibraryTransaction',
      targetId: transaction._id,
      summary: `Issued '${book.title}' to ${borrower.name} (${borrower.enrollmentNo})`,
    });

    emitToUser(borrower._id, 'library:updated', { type: 'ISSUED', transaction });
    emitToRole('librarian', 'library:updated', { type: 'ISSUED', transaction });
    await invalidateLibraryCaches();

    return res.status(201).json({
      success: true,
      message: `Book '${book.title}' issued to ${borrower.name}`,
      transaction,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Renew an issued book
const renewBook = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const tx = await LibraryTransaction.findById(transactionId).populate('book');
    if (!tx) return res.status(404).json({ success: false, message: 'Transaction record not found' });

    if (tx.renewalsCount >= 3) {
      return res.status(400).json({ success: false, message: 'Maximum 3 renewals permitted per issue' });
    }

    const newDue = new Date(tx.dueDate);
    newDue.setDate(newDue.getDate() + 14);

    tx.dueDate = newDue;
    tx.renewalsCount += 1;
    await tx.save();

    await createNotification({
      userId: tx.user,
      title: '📚 Book Loan Renewed',
      message: `Loan for '${tx.book?.title}' extended by 14 days. New Due Date: ${newDue.toLocaleDateString('en-GB')}`,
      type: 'library',
      link: '/library',
    });

    await logActivity({
      actor: req.user,
      action: 'BOOK_RENEWED',
      module: 'LIBRARY',
      targetModel: 'LibraryTransaction',
      targetId: tx._id,
      summary: `Extended due date for '${tx.book?.title}' to ${newDue.toLocaleDateString('en-GB')}`,
    });

    emitToUser(tx.user, 'library:updated', { type: 'RENEWED', transaction: tx });
    emitToRole('librarian', 'library:updated', { type: 'RENEWED', transaction: tx });

    return res.status(200).json({
      success: true,
      message: 'Book renewed for +14 days!',
      transaction: tx,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Return a book (supports transactionId OR bookId/bookCode) & auto-calculate fine
const returnBook = async (req, res) => {
  try {
    const { transactionId, bookId, bookCode, markFinePaid = false } = req.body;
    let tx = null;

    if (transactionId) {
      tx = await LibraryTransaction.findById(transactionId).populate('book user');
    } else if (bookId || bookCode) {
      const code = String(bookCode || bookId).trim();
      const book = /^[0-9a-fA-F]{24}$/.test(code)
        ? await Book.findById(code)
        : await Book.findOne({ $or: [{ bookId: { $regex: `^${code}$`, $options: 'i' } }, { qrCodeValue: code }] });
      if (book) {
        tx = await LibraryTransaction.findOne({
          book: book._id,
          status: { $in: ['ISSUED', 'OVERDUE'] },
        }).populate('book user');
      }
    }

    if (!tx) return res.status(404).json({ success: false, message: 'Active issue transaction not found' });
    if (tx.status === 'RETURNED') {
      return res.status(400).json({ success: false, message: 'Book has already been returned' });
    }

    const now = new Date();
    const settings = (await LibrarySetting.findOne()) || { finePerDay: 10 };
    const fineRate = settings.finePerDay || 10;
    const due = new Date(tx.dueDate);
    let calculatedFine = 0;
    let fineRecord = null;

    if (due < now) {
      const overdueDays = Math.max(1, Math.ceil((now - due) / (1000 * 60 * 60 * 24)));
      calculatedFine = overdueDays * fineRate;
      fineRecord = await LibraryFine.create({
        transaction: tx._id,
        user: tx.user?._id || tx.user,
        book: tx.book?._id || tx.book,
        daysOverdue: overdueDays,
        amount: calculatedFine,
        status: markFinePaid ? 'PAID' : 'PENDING',
        paidAt: markFinePaid ? now : undefined,
        collectedBy: markFinePaid ? req.user._id : undefined,
      });
    }

    tx.status = 'RETURNED';
    tx.returnDate = now;
    tx.fineAmount = calculatedFine;
    await tx.save();

    if (tx.book) {
      tx.book.availableCopies = Math.min(tx.book.totalCopies || 99, (tx.book.availableCopies || 0) + 1);
      tx.book.issuedCopies = Math.max(0, (tx.book.issuedCopies || 1) - 1);
      tx.book.inventoryHistory.push({
        action: 'BOOK_RETURNED',
        delta: 1,
        note: `Returned by ${tx.user?.name || 'Borrower'}${calculatedFine > 0 ? ` (Fine: ₹${calculatedFine})` : ''}`,
        updatedByName: req.user.name,
        updatedByEmail: req.user.email,
      });
      await tx.book.save();
    }

    const borrowerId = tx.user?._id || tx.user;
    await createNotification({
      userId: borrowerId,
      title: calculatedFine > 0 ? '⚠️ Book Returned with Overdue Fine' : '✅ Book Returned Cleanly',
      message:
        calculatedFine > 0
          ? `'${tx.book?.title}' returned with a ₹${calculatedFine} late fine (${fineRecord?.status}).`
          : `Clean return receipt generated for '${tx.book?.title}'.`,
      type: 'library',
      link: '/library',
    });

    await logActivity({
      actor: req.user,
      action: 'BOOK_RETURNED',
      module: 'LIBRARY',
      targetModel: 'LibraryTransaction',
      targetId: tx._id,
      summary: `Returned '${tx.book?.title}' from ${tx.user?.name || 'Student'}${calculatedFine > 0 ? ` (Fine ₹${calculatedFine})` : ''}`,
    });

    emitToUser(borrowerId, 'library:updated', { type: 'RETURNED', transaction: tx, fineRecord });
    emitToRole('librarian', 'library:updated', { type: 'RETURNED', transaction: tx, fineRecord });
    await invalidateLibraryCaches();

    return res.status(200).json({
      success: true,
      message:
        calculatedFine > 0
          ? `Book returned. Overdue fine of ₹${calculatedFine} recorded (${fineRecord.status}).`
          : 'Book returned cleanly and digital receipt generated.',
      transaction: tx,
      fineRecord,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Mark a recorded LibraryFine as PAID / PENDING / WAIVED
// @route  PUT /api/library/fines/:fineId
const updateFineStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const fine = await LibraryFine.findById(req.params.fineId).populate('book user');
    if (!fine) return res.status(404).json({ success: false, message: 'Fine record not found' });

    fine.status = status || 'PAID';
    if (fine.status === 'PAID') {
      fine.paidAt = new Date();
      fine.collectedBy = req.user._id;
    } else {
      fine.paidAt = null;
    }
    await fine.save();

    if (fine.transaction) {
      await LibraryTransaction.findByIdAndUpdate(fine.transaction, {
        finePaid: fine.status === 'PAID',
        fineAmount: fine.amount,
      });
    }

    if (fine.user?._id) {
      await createNotification({
        userId: fine.user._id,
        title: `💳 Library Fine ${fine.status}`,
        message: `Fine of ₹${fine.amount} for '${fine.book?.title || 'Book'}' marked as ${fine.status}.`,
        type: 'library',
        link: '/library',
      });
      emitToUser(fine.user._id, 'library:updated', { fineId: fine._id });
    }
    emitToRole('librarian', 'library:updated', { fineId: fine._id });
    emitToRole('super_admin', 'library:updated', { fineId: fine._id });

    await logActivity({
      actor: req.user,
      action: `FINE_${fine.status}`,
      module: 'LIBRARY',
      targetModel: 'LibraryFine',
      targetId: fine._id,
      summary: `Marked ₹${fine.amount} fine for ${fine.user?.name || 'Student'} as ${fine.status}`,
    });

    return res.status(200).json({ success: true, message: `Fine updated to ${fine.status}`, fine });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getStudyPods = async (req, res) => {
  try {
    const resolvedDate = (req.query.date || new Date().toISOString().split('T')[0]).trim();
    const filter = {
      bookingDate: resolvedDate,
      status: { $in: ['RESERVED', 'OCCUPIED'] },
    };
    if (req.query.zone) {
      filter.zone = req.query.zone;
    }

    const bookings = await StudyPodBooking.find(filter)
      .populate('user', 'name enrollmentNo role')
      .sort({ createdAt: -1 })
      .lean();

    const myBookings = await StudyPodBooking.find({
      user: req.user._id,
      status: { $in: ['RESERVED', 'OCCUPIED'] },
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    return res.status(200).json({
      success: true,
      date: resolvedDate,
      bookings,
      myBookings,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const reserveStudyPod = async (req, res) => {
  try {
    const { podNumber, zone, timeSlot, bookingDate } = req.body;
    const resolvedPod = String(podNumber || '204').trim();
    const resolvedZone = zone || 'Deep Focus Pod Cluster A';
    const resolvedSlot = (timeSlot || '6:00 PM - 7:30 PM').trim();
    const resolvedDate = (bookingDate || new Date().toISOString().split('T')[0]).trim();

    const conflict = await StudyPodBooking.findOne({
      podNumber: resolvedPod,
      zone: resolvedZone,
      timeSlot: resolvedSlot,
      bookingDate: resolvedDate,
      status: { $in: ['RESERVED', 'OCCUPIED'] },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `Pod #${resolvedPod} in ${resolvedZone} is already reserved for ${resolvedSlot} on ${resolvedDate}.`,
      });
    }

    const booking = await StudyPodBooking.create({
      podNumber: resolvedPod,
      zone: resolvedZone,
      user: req.user._id,
      bookingDate: resolvedDate,
      timeSlot: resolvedSlot,
      status: 'RESERVED',
    });

    await createNotification({
      userId: req.user._id,
      title: '🎧 Study Pod Reserved',
      message: `Pod #${booking.podNumber} in ${booking.zone} reserved for ${booking.timeSlot} (${booking.bookingDate}). Instant Pass: ${booking.instantPassCode}`,
      type: 'library',
      link: '/library',
    });

    emitGlobal('library:updated', { type: 'POD_RESERVED', booking });

    return res.status(201).json({
      success: true,
      message: 'Study Pod booked instantly!',
      booking,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This Study Pod slot was just reserved by another student.',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

const cancelStudyPod = async (req, res) => {
  try {
    const booking = await StudyPodBooking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Study pod reservation not found.' });
    }

    const isStaff = ['librarian', 'library_admin', 'super_admin'].includes(req.user.role);
    if (String(booking.user) !== String(req.user._id) && !isStaff) {
      return res.status(403).json({ success: false, message: 'Access denied for this reservation.' });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ success: false, message: 'Reservation is already cancelled.' });
    }

    booking.status = 'CANCELLED';
    await booking.save();

    emitGlobal('library:updated', { type: 'POD_CANCELLED', bookingId: booking._id });

    return res.status(200).json({
      success: true,
      message: `Study Pod #${booking.podNumber} reservation cancelled.`,
      booking,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Library Admin CRUD
const createBook = async (req, res) => {
  try {
    const code = req.body.bookId || `BK-${Math.floor(10000 + Math.random() * 89999)}`;
    const payload = {
      ...req.body,
      bookId: code,
      qrCodeValue: req.body.qrCodeValue || `CAMPUSPLUS:BOOK:${code}`,
      shelfLocation: req.body.shelfLocation || `Rack ${req.body.rack || 'CS-01'} • Shelf ${req.body.shelf || '1'}`,
      inventoryHistory: [
        {
          action: 'BOOK_ADDED',
          delta: Number(req.body.totalCopies || 5),
          note: 'Initial catalog intake',
          updatedByName: req.user?.name || 'Librarian',
          updatedByEmail: req.user?.email || '',
        },
      ],
    };
    const book = await Book.create(payload);
    await invalidateLibraryCaches();
    indexDocument('book', book).catch(() => {});

    await logActivity({
      actor: req.user,
      action: 'BOOK_ADDED',
      module: 'LIBRARY',
      targetModel: 'Book',
      targetId: book._id,
      summary: `Added '${book.title}' (${book.bookId}) with ${book.totalCopies} copies`,
    });

    return res.status(201).json({ success: true, message: 'Book cataloged with shelf location & QR code', book });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateBook = async (req, res) => {
  try {
    const existing = await Book.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Book not found' });

    const delta = req.body.totalCopies !== undefined ? Number(req.body.totalCopies) - existing.totalCopies : 0;
    Object.assign(existing, req.body);
    if (req.body.rack || req.body.shelf) {
      existing.shelfLocation = `Rack ${existing.rack} • Shelf ${existing.shelf}`;
    }
    if (!existing.qrCodeValue && existing.bookId) {
      existing.qrCodeValue = `CAMPUSPLUS:BOOK:${existing.bookId}`;
    }
    existing.inventoryHistory.push({
      action: req.body.archived !== undefined ? (req.body.archived ? 'BOOK_ARCHIVED' : 'BOOK_RESTORED') : 'BOOK_UPDATED',
      delta,
      note: req.body.historyNote || 'Catalog metadata or copy count updated',
      updatedByName: req.user?.name || 'Librarian',
      updatedByEmail: req.user?.email || '',
    });
    await existing.save();
    await invalidateLibraryCaches();
    indexDocument('book', existing).catch(() => {});

    await logActivity({
      actor: req.user,
      action: 'BOOK_UPDATED',
      module: 'LIBRARY',
      targetModel: 'Book',
      targetId: existing._id,
      summary: `Updated inventory for '${existing.title}' (${existing.bookId})`,
    });

    return res.status(200).json({ success: true, message: 'Book record updated', book: existing });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteBook = async (req, res) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);
    if (book) {
      await invalidateLibraryCaches();
      removeDocument('book', req.params.id).catch(() => {});
      await logActivity({
        actor: req.user,
        action: 'BOOK_DELETED',
        module: 'LIBRARY',
        targetModel: 'Book',
        targetId: req.params.id,
        summary: `Removed '${book.title}' (${book.bookId || book._id}) from catalog`,
      });
    }
    return res.status(200).json({ success: true, message: 'Book removed from catalog' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getBooks,
  getMyLibrary,
  lookupBookAndStudent,
  getLibrarianRecords,
  updateLibraryTimings,
  getJournals,
  createJournal,
  issueJournal,
  returnJournal,
  deleteJournal,
  issueBook,
  renewBook,
  returnBook,
  updateFineStatus,
  getStudyPods,
  reserveStudyPod,
  cancelStudyPod,
  createBook,
  updateBook,
  deleteBook,
};
