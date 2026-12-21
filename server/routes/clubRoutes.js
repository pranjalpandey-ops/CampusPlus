const express = require('express');
const router = express.Router();
const {
  getClubs,
  getMyMemberships,
  getClubById,
  toggleMembership,
  searchStudentsForClub,
  addClubMember,
  updateClubMember,
  removeClubMember,
  updateClubInfo,
  updateRecruitmentConfig,
  applyForRecruitment,
  getRecruitmentApplications,
  reviewRecruitmentApplication,
  createClubUpdate,
  getClubProposalsAndEvents,
  createClubProposal,
  addSubAdmin,
  removeSubAdmin,
  updateSubAdminPermissions,
  getClubMembers,
} = require('../controllers/clubController');
const { protect, requireRole } = require('../middleware/authMiddleware');

// Optional auth helper for public views vs logged-in membership flags
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return protect(req, res, next);
  }
  return next();
};

router.get('/', optionalAuth, getClubs);
router.get('/my/memberships', protect, getMyMemberships);
router.get('/:id', optionalAuth, getClubById);

// Student membership & recruitment apply
router.post('/:id/toggle-membership', protect, toggleMembership);
router.post('/:id/apply', protect, requireRole('student'), applyForRecruitment);

// Club Leader Management
router.get('/:id/search-students', protect, requireRole('club_admin', 'club_sub_admin', 'super_admin'), searchStudentsForClub);
router.get('/:id/members', protect, requireRole('teacher', 'club_admin', 'club_sub_admin', 'super_admin'), getClubMembers);
router.post('/:id/members', protect, requireRole('club_admin', 'club_sub_admin', 'super_admin'), addClubMember);
router.put('/:id/members/:memberId', protect, requireRole('club_admin', 'club_sub_admin', 'super_admin'), updateClubMember);
router.delete('/:id/members/:memberId', protect, requireRole('club_admin', 'club_sub_admin', 'super_admin'), removeClubMember);

router.put('/:id/info', protect, requireRole('club_admin', 'club_sub_admin', 'super_admin'), updateClubInfo);
router.put('/:id/recruitment', protect, requireRole('club_admin', 'super_admin'), updateRecruitmentConfig);
router.get('/:id/applications', protect, requireRole('club_admin', 'club_sub_admin', 'super_admin'), getRecruitmentApplications);
router.put('/:id/applications/:appId', protect, requireRole('club_admin', 'super_admin'), reviewRecruitmentApplication);

router.post('/:id/updates', protect, requireRole('club_admin', 'club_sub_admin', 'super_admin'), createClubUpdate);
router.get('/:id/proposals', protect, requireRole('club_admin', 'club_sub_admin', 'super_admin'), getClubProposalsAndEvents);
router.post('/:id/proposals', protect, requireRole('club_admin', 'super_admin'), createClubProposal);

// Sub-admin management
router.post('/:id/sub-admins', protect, requireRole('club_admin', 'super_admin'), addSubAdmin);
router.delete('/:id/sub-admins/:subAdminId', protect, requireRole('club_admin', 'super_admin'), removeSubAdmin);
router.put('/:id/sub-admins/:subAdminId/permissions', protect, requireRole('club_admin', 'super_admin'), updateSubAdminPermissions);

module.exports = router;
