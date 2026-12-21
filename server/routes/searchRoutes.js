const express = require('express');
const router = express.Router();
const { globalSearch, reindexCatalog } = require('../controllers/searchController');
const { protect, requireRole } = require('../middleware/authMiddleware');

router.get('/', protect, globalSearch);
router.post('/reindex', protect, requireRole('super_admin', 'admin'), reindexCatalog);

module.exports = router;
