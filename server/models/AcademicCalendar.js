const mongoose = require('mongoose');

const academicCalendarSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['HOLIDAY', 'EXAM', 'LIBRARY_SCHEDULE', 'CLUB_EVENT', 'RECRUITMENT', 'ANNOUNCEMENT', 'LECTURE'],
      default: 'ANNOUNCEMENT',
    },
    subject: { type: String, default: '', trim: true },
    department: { type: String, default: '', trim: true },
    facultyName: { type: String, default: '', trim: true },
    date: { type: Date, required: true },
    endDate: { type: Date },
    startTime: { type: String, default: '' },
    endTime: { type: String, default: '' },
    venue: { type: String, default: 'Campus Wide' },
    description: { type: String, default: '' },
    targetRoles: {
      type: [String],
      default: ['student', 'teacher', 'librarian', 'canteen_owner', 'club_admin', 'super_admin'],
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

academicCalendarSchema.index({ date: 1, type: 1 });

module.exports = mongoose.model('AcademicCalendar', academicCalendarSchema);
