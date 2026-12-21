const mongoose = require('mongoose');

const studyPodBookingSchema = new mongoose.Schema(
  {
    podNumber: { type: String, required: true },
    zone: {
      type: String,
      enum: ['Deep Focus Pod Cluster A', 'Monastic Quiet Carrels'],
      default: 'Deep Focus Pod Cluster A',
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    bookingDate: {
      type: String,
      default: () => new Date().toISOString().split('T')[0],
    },
    timeSlot: { type: String, default: '6:00 PM - 7:30 PM' },
    status: {
      type: String,
      enum: ['RESERVED', 'OCCUPIED', 'COMPLETED', 'CANCELLED'],
      default: 'RESERVED',
    },
    instantPassCode: { type: String, default: () => 'POD-' + Math.floor(100 + Math.random() * 900) },
  },
  { timestamps: true }
);

studyPodBookingSchema.index({ bookingDate: 1, zone: 1, status: 1 });
studyPodBookingSchema.index(
  { podNumber: 1, zone: 1, timeSlot: 1, bookingDate: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['RESERVED', 'OCCUPIED'] } },
  }
);

module.exports = mongoose.model('StudyPodBooking', studyPodBookingSchema);
