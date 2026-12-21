const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getCanteenOrders,
  getCanteenTransactions,
  verifyOrderCode,
  markOrderCollected,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, requireRole, requireCanteenAccess } = require('../middleware/authMiddleware');

// Student endpoints
router.post('/', protect, createOrder);
router.get('/my', protect, getMyOrders);

// Canteen Owner & Super Admin scoped endpoints
router.get('/canteen/orders', protect, requireRole('canteen_owner', 'super_admin'), getCanteenOrders);
router.get('/canteen/transactions', protect, requireRole('canteen_owner', 'super_admin'), getCanteenTransactions);
router.post('/verify-code', protect, requireRole('canteen_owner', 'super_admin'), verifyOrderCode);
router.post('/collect-verified', protect, requireRole('canteen_owner', 'super_admin'), markOrderCollected);
router.put('/:id/status', protect, requireRole('canteen_owner', 'super_admin'), updateOrderStatus);
router.get('/:id', protect, getOrderById);

module.exports = router;
