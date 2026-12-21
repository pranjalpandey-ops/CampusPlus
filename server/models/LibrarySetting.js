const mongoose = require('mongoose');

const librarySettingSchema = new mongoose.Schema(
  {
    openTime: { type: String, default: '08:00 AM' },
    closeTime: { type: String, default: '10:00 PM' },
    weekendTimings: { type: String, default: '09:00 AM - 06:00 PM' },
    examHoursExtended: { type: Boolean, default: true },
    nightReadingHall: { type: String, default: 'Open 24/7 with NFC Turnstile Bypass' },
    statusMessage: { type: String, default: 'Regular Semester Hours Active' },
    finePerDay: { type: Number, default: 10 },
    maxBorrowDays: { type: Number, default: 14 },
    examPeriodTimings: { type: String, default: '07:00 AM - 12:00 AM (Midnight)' },
    holidays: [
      {
        date: { type: String },
        title: { type: String },
      },
    ],
    lastUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LibrarySetting', librarySettingSchema);
