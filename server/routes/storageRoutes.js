const express = require('express');
const multer = require('multer');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  uploadFile,
  presignUpload,
  getSignedAccessUrl,
  streamLocalSignedDownload,
  removeStoredObject,
} = require('../controllers/storageController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB upper cap before per-folder MIME/size check
});

router.get('/local-download/:token', streamLocalSignedDownload);
router.post('/upload', protect, upload.single('file'), uploadFile);
router.post('/presign-upload', protect, presignUpload);
router.get('/signed-url', protect, getSignedAccessUrl);
router.delete('/object', protect, removeStoredObject);

module.exports = router;
