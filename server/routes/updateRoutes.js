const express = require('express');
const router = express.Router();
const { getUpdates, createUpdate, toggleKudos, deleteUpdate } = require('../controllers/updateController');
const { protect, requireRole } = require('../middleware/authMiddleware');

router.get('/', getUpdates);
router.post('/', protect, requireRole('super_admin', 'admin'), createUpdate);
router.post('/:id/kudos', protect, toggleKudos);
router.delete('/:id', protect, requireRole('super_admin', 'admin'), deleteUpdate);

module.exports = router;
