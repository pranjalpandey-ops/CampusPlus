const express = require('express');
const router = express.Router();
const {
  getCalendarEvents,
  createCalendarEvent,
  deleteCalendarEvent,
} = require('../controllers/calendarController');
const { protect, requireRole } = require('../middleware/authMiddleware');

router.get('/', protect, getCalendarEvents);
router.post('/', protect, requireRole('super_admin', 'admin', 'librarian', 'club_admin', 'teacher'), createCalendarEvent);
router.delete('/:id', protect, requireRole('super_admin', 'admin', 'librarian', 'club_admin', 'teacher'), deleteCalendarEvent);

module.exports = router;
