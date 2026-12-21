const express = require('express');
const multer = require('multer');
const router = express.Router();
const {
  getNotes,
  createNote,
  downloadNote,
  deleteNote,
} = require('../controllers/noteController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

router.get('/', protect, getNotes);
router.get('/:id/download', protect, downloadNote);
router.post(
  '/',
  protect,
  requireRole('teacher', 'super_admin', 'admin'),
  upload.single('file'),
  createNote
);
router.delete(
  '/:id',
  protect,
  requireRole('teacher', 'super_admin', 'admin'),
  deleteNote
);

module.exports = router;
