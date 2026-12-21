const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'campusplus_super_secret_jwt_key_2026';

// 1. Core Authentication Check
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not found or session revoked' });
      }
      next();
    } catch (error) {
      console.error('JWT Error:', error.message);
      return res.status(401).json({ success: false, message: 'Session expired or invalid token. Please log in again.' });
    }
  } else {
    return res.status(401).json({ success: false, message: 'No authorization token provided' });
  }
};

// 2. Strict Role-Based Access Control
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    // Normalize roles (handle super_admin vs admin aliases)
    const userRole = req.user.role === 'admin' ? 'super_admin' : req.user.role;
    const normalizedAllowed = allowedRoles.map(r => (r === 'admin' ? 'super_admin' : r));

    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access Denied: Role '${req.user.role}' is not authorized to access this resource. Required: [${allowedRoles.join(', ')}]`,
      });
    }
    next();
  };
};

// 3. Canteen Access Scoping Middleware
const requireCanteenAccess = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  const userRole = req.user.role === 'admin' ? 'super_admin' : req.user.role;
  if (userRole === 'super_admin') {
    return next();
  }

  if (userRole !== 'canteen_owner') {
    return res.status(403).json({ success: false, message: 'Access Denied: Canteen Owner authorization required' });
  }

  const targetCanteenId = req.params.canteenId || req.body.canteenId || req.query.canteenId;
  if (targetCanteenId && req.user.canteenId && req.user.canteenId.toString() !== targetCanteenId.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access Denied: You cannot view or modify data belonging to another canteen facility.',
    });
  }

  next();
};

// 4. Club & Sub-Admin Permission Scoping Middleware
const requireClubAccess = (permissionRequired = null) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const userRole = req.user.role === 'admin' ? 'super_admin' : req.user.role;
    if (userRole === 'super_admin') {
      return next();
    }

    if (userRole !== 'club_admin' && userRole !== 'club_sub_admin') {
      return res.status(403).json({ success: false, message: 'Access Denied: Club Administrator authorization required' });
    }

    const targetClubId = req.params.clubId || req.body.clubId || req.query.clubId;
    if (targetClubId && req.user.clubId && req.user.clubId.toString() !== targetClubId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access Denied: You cannot access or manage another club organization.',
      });
    }

    // Check granular sub-admin permission if applicable
    if (userRole === 'club_sub_admin' && permissionRequired) {
      const perms = req.user.subAdminPermissions || {};
      if (!perms[permissionRequired]) {
        return res.status(403).json({
          success: false,
          message: `Access Denied: Sub-Admin lacks permission '${permissionRequired}' for this club action.`,
        });
      }
    }

    next();
  };
};

module.exports = {
  protect,
  requireAuth: protect,
  requireRole,
  requireCanteenAccess,
  requireClubAccess,
  JWT_SECRET,
};
