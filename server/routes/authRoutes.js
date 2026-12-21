const express = require('express');
const router = express.Router();
const { register, login, getMe, updateProfile, switchDemoRole } = require('../controllers/authController');
const { protect, requireRole } = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, requireRole('super_admin', 'admin'), updateProfile);
router.post('/switch-role', switchDemoRole);

module.exports = router;
