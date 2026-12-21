const express = require('express');
const router = express.Router();
const {
  getAdminStats,
  getCanteenSummaries,
  getAllUsers,
  createManagedUser,
  updateUserRole,
  deleteManagedUser,
  getAllProposals,
  reviewEventProposal,
  getAuditLogs,
} = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/authMiddleware');

router.get('/stats', protect, requireRole('super_admin', 'admin'), getAdminStats);
router.get('/canteens-summary', protect, requireRole('super_admin', 'admin'), getCanteenSummaries);
router.get('/users', protect, requireRole('super_admin', 'admin'), getAllUsers);
router.post('/users', protect, requireRole('super_admin', 'admin'), createManagedUser);
router.put('/users/:id', protect, requireRole('super_admin', 'admin'), updateUserRole);
router.put('/users/:id/role', protect, requireRole('super_admin', 'admin'), updateUserRole);
router.put('/users/:id/status', protect, requireRole('super_admin', 'admin'), updateUserRole);
router.delete('/users/:id', protect, requireRole('super_admin', 'admin'), deleteManagedUser);
router.get('/proposals', protect, requireRole('super_admin', 'admin'), getAllProposals);
router.put('/proposals/:proposalId', protect, requireRole('super_admin', 'admin'), reviewEventProposal);
router.get('/audit-logs', protect, requireRole('super_admin', 'admin'), getAuditLogs);

module.exports = router;
