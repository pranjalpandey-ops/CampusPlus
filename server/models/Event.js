const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    clubName: { type: String, required: true },
    clubLogo: { type: String },
    category: {
      type: String,
      enum: ['Hackathons', 'Workshops', 'Cultural', 'Technical', 'Sports', 'Symposiums'],
      default: 'Technical',
    },
    trackBadge: { type: String, default: 'HACKATHON • 36 HOURS' },
    bannerImage: { type: String, required: true },
    eventDate: { type: Date, required: true },
    dateDisplay: { type: String, default: 'Oct 8, 2026' },
    timeDisplay: { type: String, default: '9:00 AM - Oct 9, 9:00 PM' },
    startTime: { type: String, default: '09:00 AM' },
    endTime: { type: String, default: '09:00 PM' },
    venue: { type: String, required: true },
    capacity: { type: Number, required: true, default: 200 },
    registeredCount: { type: Number, default: 0 },
    prizePool: { type: String, default: '₹2,50,000 Pool' },
    startsIn: { type: String, default: 'Starts in 24h' },
    syllabus: [{ type: String }],
    isFlagship: { type: Boolean, default: false },
    isOpenCampus: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['Upcoming', 'Ongoing', 'Completed'],
      default: 'Upcoming',
    },
  },
  { timestamps: true }
);

eventSchema.index({ status: 1, eventDate: 1 });
eventSchema.index({ category: 1, status: 1 });

module.exports = mongoose.model('Event', eventSchema);
