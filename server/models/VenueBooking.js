const mongoose = require('mongoose');

const venueBookingSchema = new mongoose.Schema(
  {
    venueName: {
      type: String,
      required: true,
      enum: ['Main Auditorium', 'Seminar Hall B', 'Sports Arena', 'Innovation Lab 4', 'Music Room'],
    },
    eventTitle: { type: String, required: true },
    bookedBy: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    date: { type: String, required: true }, // Format YYYY-MM-DD or readable string
    startTime: { type: String, required: true }, // e.g. "04:30 PM" or "16:30"
    endTime: { type: String, required: true },
    status: {
      type: String,
      enum: ['CONFIRMED', 'IN_PROGRESS', 'SCHEDULED', 'OPEN_FOR_WALK_INS', 'CANCELLED'],
      default: 'CONFIRMED',
    },
    badgeText: { type: String, default: 'Rehearsal Block' },
    hasLivestream: { type: Boolean, default: false },
  },
  { timestamps: true }
);

venueBookingSchema.index({ venueName: 1, date: 1, status: 1 });
venueBookingSchema.index(
  { venueName: 1, date: 1, startTime: 1, endTime: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['CONFIRMED', 'IN_PROGRESS', 'SCHEDULED', 'OPEN_FOR_WALK_INS'] },
    },
  }
);

module.exports = mongoose.model('VenueBooking', venueBookingSchema);
