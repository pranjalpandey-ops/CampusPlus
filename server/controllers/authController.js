const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/authMiddleware');

const generateToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: '30d' });
};

const formatUserPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  canteenId: user.canteenId,
  canteenName: user.canteenName,
  canteenSlug: user.canteenSlug,
  clubId: user.clubId,
  clubName: user.clubName,
  clubSlug: user.clubSlug,
  subAdminPermissions: user.subAdminPermissions,
  enrollmentNo: user.enrollmentNo,
  branch: user.branch,
  year: user.year,
  phone: user.phone,
  avatar: user.avatar,
  bio: user.bio,
  activeStatus: user.activeStatus,
  mealCredits: user.mealCredits,
  quickPassId: user.quickPassId,
  accessTier: user.accessTier,
});

// @desc   Register a new student
// @route  POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, enrollmentNo, branch, year, phone } = req.body;

    if (!name || !email || !password || !enrollmentNo) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const emailExists = await User.findOne({ email: email.toLowerCase() });
    if (emailExists) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const enrollExists = await User.findOne({ enrollmentNo: enrollmentNo.toUpperCase() });
    if (enrollExists) {
      return res.status(400).json({ success: false, message: 'Enrollment number already registered' });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      enrollmentNo: enrollmentNo.toUpperCase(),
      branch: branch || 'Computer Science & Engineering',
      year: year || '3rd Year (Class of 2026)',
      phone: phone || '+91 98765 43210',
      role: 'student',
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    console.error('Registration Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error during registration' });
  }
};

// @desc   Login user
// @route  POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please enter email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. User not found.' });
    }
    if (user.activeStatus === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently suspended. Please contact the Super Admin.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Incorrect password.' });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get current user profile
// @route  GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.status(200).json({
      success: true,
      user: formatUserPayload(user),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   1-Click Demo Role Login (All 6 core Campus+ roles + isolated canteen outlets)
// @route  POST /api/auth/switch-role
const switchDemoRole = async (req, res) => {
  try {
    const { targetRole, email } = req.body;

    const demoEmailMap = {
      student: 'aarav.patel@campusplus.edu',
      teacher: 'prof.verma@campusplus.edu',
      canteen_owner: 'canteen.main@campusplus.edu',
      librarian: 'library.admin@campusplus.edu',
      club_admin: 'priya.sharma@campusplus.edu',
      super_admin: 'admin@campusplus.edu',
      admin: 'admin@campusplus.edu',
    };

    const allowedDemoRoles = Object.keys(demoEmailMap);
    if (!allowedDemoRoles.includes(targetRole)) {
      return res.status(400).json({
        success: false,
        message: `Unsupported demo role: ${targetRole}`,
      });
    }

    const allowedCanteenEmails = [
      'canteen.main@campusplus.edu',
      'canteen.ccd@campusplus.edu',
      'canteen.juice@campusplus.edu',
      'canteen.foodcourt@campusplus.edu',
    ];

    let targetEmail = demoEmailMap[targetRole];
    if (targetRole === 'canteen_owner' && email && allowedCanteenEmails.includes(email.toLowerCase())) {
      targetEmail = email.toLowerCase();
    }

    let user = await User.findOne({ email: targetEmail });
    if (!user) {
      user = await User.findOne({ role: targetRole === 'admin' ? 'super_admin' : targetRole });
    }

    if (!user) {
      return res.status(404).json({ success: false, message: `No demo account found for role: ${targetRole}` });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: `Signed in as ${user.name} (${user.role})`,
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update user profile
// @route  PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    if (!['super_admin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Profile editing is restricted to Super Admin. Please contact your campus administrator.',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { name, phone, avatar, branch, year, bio } = req.body;
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (avatar !== undefined) user.avatar = avatar;
    if (branch !== undefined) user.branch = branch;
    if (year !== undefined) user.year = year;
    if (bio !== undefined) user.bio = bio;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: formatUserPayload(user),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  switchDemoRole,
};
