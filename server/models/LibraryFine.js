const mongoose = require('mongoose');

const libraryFineSchema = new mongoose.Schema(
  {
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'LibraryTransaction', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    daysOverdue: { type: Number, required: true, min: 1 },
    amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['PENDING', 'PAID', 'WAIVED'],
      default: 'PENDING',
    },
    paidAt: { type: Date },
    collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, default: 'Late return fine' },
  },
  { timestamps: true }
);

libraryFineSchema.index({ user: 1, status: 1 });
libraryFineSchema.index({ transaction: 1 });

module.exports = mongoose.model('LibraryFine', libraryFineSchema);
