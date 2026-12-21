const express = require('express');
const router = express.Router();
const { getVenueSchedule, bookVenue, cancelVenueBooking } = require('../controllers/venueController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/schedule', protect, getVenueSchedule);
router.post('/book', protect, authorize('club_admin', 'super_admin'), bookVenue);
router.delete('/:id', protect, authorize('super_admin'), cancelVenueBooking);

module.exports = router;
