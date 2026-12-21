const express = require('express');
const router = express.Router();
const {
  getEvents,
  registerForEvent,
} = require('../controllers/eventController');
const { protect, requireRole } = require('../middleware/authMiddleware');

// Events are STRICTLY permitted for Students and Teachers only
router.get('/', protect, requireRole('student', 'teacher'), getEvents);
router.post('/:id/register', protect, requireRole('student', 'teacher'), registerForEvent);

module.exports = router;
