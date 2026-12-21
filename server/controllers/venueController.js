const VenueBooking = require('../models/VenueBooking');

// Helper to check time overlap
const isOverlapping = (startA, endA, startB, endB) => {
  // Convert standard strings to 24-hour minutes for comparison
  const parseToMinutes = (str) => {
    if (!str) return 0;
    const clean = str.trim().toUpperCase();
    const match = clean.match(/(\d+):(\d+)\s*(AM|PM)?/);
    if (!match) return 0;
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const meridiem = match[3];

    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  const aStart = parseToMinutes(startA);
  const aEnd = parseToMinutes(endA);
  const bStart = parseToMinutes(startB);
  const bEnd = parseToMinutes(endB);

  return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
};

// @desc   Get live venue schedule & timeline
// @route  GET /api/venues/schedule
const getVenueSchedule = async (req, res) => {
  try {
    const { date } = req.query;
    const query = {};
    if (date) query.date = date;

    const bookings = await VenueBooking.find(query).sort({ date: 1, startTime: 1 });
    return res.status(200).json({ success: true, count: bookings.length, schedule: bookings });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create a venue booking with strict conflict prevention
// @route  POST /api/venues/book
const bookVenue = async (req, res) => {
  try {
    const { venueName, eventTitle, bookedBy, date, startTime, endTime, badgeText } = req.body;

    if (!venueName || !eventTitle || !date || !startTime || !endTime) {
      return res.status(400).json({ success: false, message: 'Please provide all booking details' });
    }

    // Find any existing active bookings for the same venue on the same date
    const existingBookings = await VenueBooking.find({
      venueName,
      date,
      status: { $ne: 'CANCELLED' },
    });

    for (const existing of existingBookings) {
      if (isOverlapping(startTime, endTime, existing.startTime, existing.endTime)) {
        return res.status(409).json({
          success: false,
          message: `Booking Conflict! ${venueName} is already booked for "${existing.eventTitle}" from ${existing.startTime} to ${existing.endTime}.`,
        });
      }
    }

    const booking = await VenueBooking.create({
      venueName,
      eventTitle,
      bookedBy: bookedBy || req.user.name,
      user: req.user._id,
      date,
      startTime,
      endTime,
      badgeText: badgeText || 'Scheduled Session',
      status: 'CONFIRMED',
    });

    return res.status(201).json({
      success: true,
      message: `Venue ${venueName} booked successfully for ${startTime} - ${endTime}!`,
      booking,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete / cancel venue booking
// @route  DELETE /api/venues/:id
const cancelVenueBooking = async (req, res) => {
  try {
    await VenueBooking.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Booking released' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getVenueSchedule,
  bookVenue,
  cancelVenueBooking,
};
