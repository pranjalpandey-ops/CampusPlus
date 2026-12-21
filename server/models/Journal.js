const mongoose = require('mongoose');

const journalSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    authors: { type: String, required: true },
    department: { type: String, default: 'Computer Science & Engineering' },
    publicationYear: { type: Number, default: 2026 },
    volume: { type: String, default: 'Vol. 14, Issue 2' },
    issn: { type: String, default: 'ISSN 2349-5162' },
    publisher: { type: String, default: 'IEEE / Campus+ Research Press' },
    section: { type: String, default: 'Research Archival Bay 3' },
    abstract: { type: String, required: true },
    doi: { type: String, default: '10.1109/CAMPUS.2026.10492' },
    isAvailable: { type: Boolean, default: true },
    issuedCount: { type: Number, default: 0 },
    currentHolder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    issuedAt: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    circulationHistory: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        borrowerName: { type: String },
        borrowerRollNo: { type: String },
        issueDate: { type: Date },
        returnDate: { type: Date },
        status: { type: String, enum: ['ISSUED', 'RETURNED'], default: 'ISSUED' },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Journal', journalSchema);
