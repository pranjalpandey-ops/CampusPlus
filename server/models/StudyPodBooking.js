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

module.exports = mongoose.model('StudyPodBooking', studyPodBookingSchema);
