const mongoose = require('mongoose');

const clubSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    category: {
      type: String,
      enum: ['Technical', 'Cultural', 'Sports', 'Creative', 'Entrepreneurship', 'Social Impact'],
      default: 'Technical',
    },
    tagline: { type: String, default: 'Building the next-generation engineers and creators.' },
    description: { type: String, required: true },
    logo: { type: String, required: true },
    bannerImage: { type: String, default: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=800' },
    coordinatorName: { type: String, required: true },
    coordinatorEmail: { type: String, required: true },
    coordinator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    subAdmins: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        name: { type: String, required: true },
        email: { type: String, required: true },
        roleTitle: { type: String, default: 'Technical Lead' },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    recruitmentEnabled: { type: Boolean, default: false },
    eventCreationEnabled: { type: Boolean, default: true },
    recruitmentStartDate: { type: Date },
    recruitmentEndDate: { type: Date },
    recruitmentDescription: { type: String, default: 'Open applications for student innovators, organizers, and builders.' },
    openPositions: { type: [String], default: ['Technical Member', 'Design & Media', 'Operations'] },
    recruitmentNotice: { type: String, default: 'Recruitment applications open for eligible students.' },
    membersCount: { type: Number, default: 120 },
    eventsCount: { type: Number, default: 8 },
    projectsCount: { type: Number, default: 14 },
    charterStatus: { type: String, default: 'Chartered Tier 1' },
    meetingSchedule: { type: String, default: 'Every Thursday, 5:30 PM • Seminar Hall B' },
    achievements: [{ type: String }],
    socials: {
      discord: { type: String, default: 'https://discord.gg/campusplus' },
      github: { type: String, default: 'https://github.com/campusplus' },
      instagram: { type: String, default: 'https://instagram.com/campusplus' },
      linkedin: { type: String, default: 'https://linkedin.com/company/campusplus' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Club', clubSchema);
