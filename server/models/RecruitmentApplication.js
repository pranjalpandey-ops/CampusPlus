const mongoose = require('mongoose');

const recruitmentApplicationSchema = new mongoose.Schema(
  {
    club: { type: mongoose.Schema.Types.ObjectId, ref: 'Club', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    position: { type: String, default: 'General Member' },
    statement: { type: String, required: true, trim: true },
    skills: { type: String, default: '' },
    portfolioUrl: { type: String, default: '' },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'REJECTED'],
      default: 'PENDING',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    reviewNote: { type: String, default: '' },
  },
  { timestamps: true }
);

recruitmentApplicationSchema.index({ club: 1, student: 1, status: 1 });

module.exports = mongoose.model('RecruitmentApplication', recruitmentApplicationSchema);
