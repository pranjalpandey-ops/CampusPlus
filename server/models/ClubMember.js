const mongoose = require('mongoose');

const clubMemberSchema = new mongoose.Schema(
  {
    club: { type: mongoose.Schema.Types.ObjectId, ref: 'Club', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: {
      type: String,
      enum: ['Member', 'Lead', 'Core Team', 'Coordinator'],
      default: 'Member',
    },
    isCoreMember: { type: Boolean, default: false },
    designation: { type: String, default: 'Club Member' },
    department: { type: String, default: '' },
    photo: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

clubMemberSchema.index({ club: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('ClubMember', clubMemberSchema);
