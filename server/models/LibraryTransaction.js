const mongoose = require('mongoose');

const libraryTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    returnDate: { type: Date },
    status: {
      type: String,
      enum: ['ISSUED', 'RETURNED', 'OVERDUE'],
      default: 'ISSUED',
    },
    fineAmount: { type: Number, default: 0 },
    finePaid: { type: Boolean, default: false },
    renewalsCount: { type: Number, default: 0 },
    qrToken: { type: String, default: () => 'LIB-TOKEN-' + Math.floor(100000 + Math.random() * 900000) },
  },
  { timestamps: true }
);

libraryTransactionSchema.index({ user: 1, status: 1, dueDate: 1 });
libraryTransactionSchema.index({ book: 1, status: 1 });
libraryTransactionSchema.index({ status: 1, dueDate: 1 });

module.exports = mongoose.model('LibraryTransaction', libraryTransactionSchema);
