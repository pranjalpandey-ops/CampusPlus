const mongoose = require('mongoose');

const eventProposalSchema = new mongoose.Schema(
  {
    club: { type: mongoose.Schema.Types.ObjectId, ref: 'Club', required: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    objective: { type: String, required: true },
    category: {
      type: String,
      enum: ['Hackathons', 'Workshops', 'Cultural', 'Technical', 'Sports', 'Symposiums'],
      default: 'Technical',
    },
    proposedDate: { type: Date, required: true },
    startTime: { type: String, default: '10:00 AM' },
    endTime: { type: String, default: '04:00 PM' },
    venue: { type: String, required: true },
    estimatedBudget: { type: Number, default: 0 },
    requiredResources: { type: String, default: 'Audio/Visual, Seating, Power Backup' },
    expectedParticipants: { type: Number, default: 100 },
    posterUrl: {
      type: String,
      default: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=900',
    },
    status: {
      type: String,
      enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED'],
      default: 'SUBMITTED',
    },
    reviewNotes: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    publishedEvent: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  },
  { timestamps: true }
);

eventProposalSchema.index({ club: 1, status: 1 });

module.exports = mongoose.model('EventProposal', eventProposalSchema);
