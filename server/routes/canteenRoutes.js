const express = require('express');
const router = express.Router();
const {
  getCanteens,
  getCanteenById,
  getMenuItems,
  toggleItemAvailability,
  toggleDailySpecial,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} = require('../controllers/canteenController');
const { protect, requireRole } = require('../middleware/authMiddleware');

router.get('/', protect, getCanteens);
router.get('/menu', protect, getMenuItems);
router.get('/:id', protect, getCanteenById);

// Canteen Owner & Super Admin scoped operations
router.put('/menu/:id/toggle-availability', protect, requireRole('canteen_owner', 'super_admin'), toggleItemAvailability);
router.put('/menu/:id/special', protect, requireRole('canteen_owner', 'super_admin'), toggleDailySpecial);
router.post('/menu', protect, requireRole('canteen_owner', 'super_admin'), createMenuItem);
router.put('/menu/:id', protect, requireRole('canteen_owner', 'super_admin'), updateMenuItem);
router.delete('/menu/:id', protect, requireRole('canteen_owner', 'super_admin'), deleteMenuItem);

module.exports = router;
