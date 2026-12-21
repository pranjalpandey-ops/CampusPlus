const Book = require('../models/Book');
const Club = require('../models/Club');
const Event = require('../models/Event');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const User = require('../models/User');
const StudyNote = require('../models/StudyNote');
const Alumni = require('../models/Alumni');
const { searchIndex, syncCatalogToElasticsearch } = require('../services/elasticsearchService');

// @desc   Role-aware global search across Books, Students, Clubs, Events, Canteen items & Orders
// @route  GET /api/search?q=...
const globalSearch = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q || q.length < 2) {
      return res.status(200).json({
        success: true,
        engine: 'none',
        results: { books: [], students: [], clubs: [], events: [], menuItems: [], orders: [] },
      });
    }

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const role = req.user.role;

    const allowedEsTypes = ['club'];
    if (['student', 'teacher', 'librarian', 'super_admin', 'admin'].includes(role)) {
      allowedEsTypes.push('book');
    }
    if (['student', 'teacher', 'club_admin', 'super_admin', 'admin'].includes(role)) {
      allowedEsTypes.push('event');
    }
    if (['student', 'teacher', 'canteen_owner', 'super_admin', 'admin'].includes(role)) {
      allowedEsTypes.push('menuItem');
    }

    // Attempt Elasticsearch full-text + fuzzy relevance search first when enabled & healthy
    const esResults = await searchIndex({
      query: q,
      types: allowedEsTypes,
      canteenId: role === 'canteen_owner' ? req.user.canteenId : null,
      limit: 6,
    });

    const tasks = {};

    // Books (Student, Teacher, Librarian, Super Admin)
    if (!esResults && ['student', 'teacher', 'librarian', 'super_admin', 'admin'].includes(role)) {
      tasks.books = Book.find({
        archived: { $ne: true },
        $or: [{ title: regex }, { author: regex }, { bookId: regex }, { category: regex }, { isbn: regex }],
      })
        .limit(6)
        .select('title author bookId shelfLocation availableCopies totalCopies');
    }

    // Students (Librarian, Club Admin, Teacher, Super Admin - always fetched directly from MongoDB RBAC)
    if (['librarian', 'club_admin', 'teacher', 'super_admin', 'admin'].includes(role)) {
      tasks.students = User.find({
        role: 'student',
        $or: [{ name: regex }, { enrollmentNo: regex }, { email: regex }, { branch: regex }],
      })
        .limit(6)
        .select('name enrollmentNo email branch year avatar');
    }

    // Clubs (All roles)
    if (!esResults) {
      tasks.clubs = Club.find({
        $or: [{ name: regex }, { category: regex }, { tagline: regex }],
      })
        .limit(6)
        .select('name slug category membersCount logo');
    }

    // Events (Student, Teacher, Club Admin, Super Admin)
    if (!esResults && ['student', 'teacher', 'club_admin', 'super_admin', 'admin'].includes(role)) {
      tasks.events = Event.find({
        $or: [{ title: regex }, { clubName: regex }, { venue: regex }, { category: regex }],
      })
        .limit(6)
        .select('title clubName venue eventDate dateDisplay status');
    }

    // Canteen Items (Student, Teacher, Canteen Owner, Super Admin)
    if (!esResults && ['student', 'teacher', 'canteen_owner', 'super_admin', 'admin'].includes(role)) {
      const menuQuery = { $or: [{ name: regex }, { category: regex }, { description: regex }] };
      if (role === 'canteen_owner' && req.user.canteenId) {
        menuQuery.canteen = req.user.canteenId;
      }
      tasks.menuItems = MenuItem.find(menuQuery)
        .populate('canteen', 'name')
        .limit(6)
        .select('name price category isAvailable canteenName canteen');
    }

    // Orders (Student/Teacher -> own, Canteen Owner -> own canteen, Super Admin -> all - always MongoDB)
    if (['student', 'teacher', 'canteen_owner', 'super_admin', 'admin'].includes(role)) {
      const orderQuery = { $or: [{ orderNumber: regex }, { verificationCode: regex }, { canteenName: regex }] };
      if (role === 'student' || role === 'teacher') {
        orderQuery.user = req.user._id;
      } else if (role === 'canteen_owner' && req.user.canteenId) {
        orderQuery.canteen = req.user.canteenId;
      }
      tasks.orders = Order.find(orderQuery)
        .limit(6)
        .select('orderNumber canteenName status totalAmount verificationCode createdAt');
    }

    const keys = Object.keys(tasks);
    const resolved = await Promise.all(keys.map((k) => tasks[k]));
    const results = {
      books: esResults?.books || [],
      students: [],
      clubs: esResults?.clubs || [],
      events: esResults?.events || [],
      menuItems: esResults?.menuItems || [],
      orders: [],
    };
    keys.forEach((k, i) => {
      results[k] = resolved[i] || [];
    });

    return res.status(200).json({
      success: true,
      engine: esResults ? 'elasticsearch' : 'mongodb',
      results,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Synchronize MongoDB catalog documents into Elasticsearch (Super Admin only)
// @route  POST /api/search/reindex
const reindexCatalog = async (req, res) => {
  try {
    const summary = await syncCatalogToElasticsearch({
      Book,
      Club,
      Event,
      MenuItem,
      StudyNote,
      Alumni,
    });
    return res.status(200).json({ success: true, ...summary });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { globalSearch, reindexCatalog };
