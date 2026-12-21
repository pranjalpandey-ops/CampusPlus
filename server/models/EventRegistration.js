const mongoose = require('mongoose');

const eventRegistrationSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    registrationDate: { type: Date, default: Date.now },
    qrTicket: { type: String, default: () => 'CAMPUS-EVT-' + Math.floor(10000 + Math.random() * 90000) },
    status: {
      type: String,
      enum: ['CONFIRMED', 'WAITLIST', 'CANCELLED'],
      default: 'CONFIRMED',
    },
  },
  { timestamps: true }
);

eventRegistrationSchema.index({ event: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('EventRegistration', eventRegistrationSchema);
