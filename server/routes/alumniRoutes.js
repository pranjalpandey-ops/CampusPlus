const express = require('express');
const router = express.Router();
const {
  getAlumni,
  getAlumniById,
  createAlumni,
} = require('../controllers/alumniController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/', protect, getAlumni);
router.get('/:id', protect, getAlumniById);
router.post('/', protect, authorize('super_admin'), createAlumni);

module.exports = router;
