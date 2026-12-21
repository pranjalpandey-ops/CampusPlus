const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorName: { type: String, default: 'System' },
    actorEmail: { type: String, default: 'system@campusplus.edu' },
    actorRole: { type: String, default: 'system' },
    action: { type: String, required: true, trim: true },
    module: {
      type: String,
      enum: ['LIBRARY', 'CANTEEN', 'CLUB', 'EVENT', 'AUTH', 'ADMIN', 'CALENDAR', 'NOTES', 'PAYMENT', 'SYSTEM'],
      default: 'SYSTEM',
    },
    targetModel: { type: String },
    targetId: { type: String },
    summary: { type: String, required: true },
    status: {
      type: String,
      enum: ['SUCCESS', 'BLOCKED', 'WARNING'],
      default: 'SUCCESS',
    },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

activityLogSchema.index({ module: 1, createdAt: -1 });
activityLogSchema.index({ actor: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
