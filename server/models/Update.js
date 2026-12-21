const mongoose = require('mongoose');

const updateSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    content: { type: String, required: true },
    description: { type: String },
    image: {
      type: String,
      default: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=600',
    },
    category: {
      type: String,
      enum: [
        'ACADEMIC',
        'EXAM',
        'HOLIDAY',
        'ADMIN',
        'URGENT',
        'EVENT',
        'EVENTS',
        'GENERAL',
        'ANNOUNCEMENTS',
        'CLUBS',
        'ACHIEVEMENTS',
        'COMPETITIONS',
        'NOTICES',
      ],
      default: 'ACADEMIC',
    },
    priority: {
      type: String,
      enum: ['NORMAL', 'HIGH', 'URGENT'],
      default: 'NORMAL',
    },
    pinned: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, default: 'Office of Dean & Super Admin' },
    organizationName: { type: String, default: '' },
    club: { type: mongoose.Schema.Types.ObjectId, ref: 'Club', default: null },
    targetAudience: {
      type: String,
      enum: ['ALL', 'ALL_STUDENTS', 'CLUB_MEMBERS', 'CORE_MEMBERS'],
      default: 'ALL',
    },
    attachmentUrl: { type: String, default: '' },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days default expiry
    },
    isPublished: { type: Boolean, default: true },
    kudosCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

updateSchema.index({ expiresAt: 1, isPublished: 1, createdAt: -1 });
updateSchema.index({ club: 1, createdAt: -1 });

module.exports = mongoose.model('Update', updateSchema);
