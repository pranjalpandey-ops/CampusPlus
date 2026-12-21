const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    bookId: { type: String, unique: true, sparse: true },
    isbn: { type: String, unique: true, sparse: true },
    title: { type: String, required: true },
    author: { type: String, required: true },
    publisher: { type: String, default: 'Pearson Education' },
    edition: { type: String, default: '10th Edition' },
    publicationYear: { type: Number, default: 2024 },
    category: { type: String, default: 'Computer Science' },
    section: {
      type: String,
      enum: [
        'Computer Science',
        'Engineering',
        'Mathematics',
        'Physics',
        'Literature',
        'Competitive Exams',
        'Reference',
        'Research'
      ],
      default: 'Computer Science',
    },
    rack: { type: String, default: 'CS-04' },
    shelf: { type: String, default: '2' },
    shelfLocation: { type: String, default: 'Rack CS-04 • Shelf 2' },
    condition: { type: String, enum: ['New', 'Good', 'Fair', 'Damaged', 'Missing'], default: 'Good' },
    description: { type: String, default: 'Standard university textbook and reference edition.' },
    qrCodeValue: { type: String },
    totalCopies: { type: Number, default: 5 },
    availableCopies: { type: Number, default: 4 },
    issuedCopies: { type: Number, default: 1 },
    missingCopies: { type: Number, default: 0 },
    damagedCopies: { type: Number, default: 0 },
    archived: { type: Boolean, default: false },
    inventoryHistory: [
      {
        action: { type: String },
        delta: { type: Number, default: 0 },
        note: { type: String },
        updatedByName: { type: String },
        updatedByEmail: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    coverImage: {
      type: String,
      default: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
    },
    callNumber: { type: String, default: 'LIB-CS-4091' },
    rating: { type: Number, default: 4.8 },
  },
  { timestamps: true }
);

bookSchema.index({ category: 1, archived: 1 });
bookSchema.index({ section: 1, rack: 1, availableCopies: 1 });
bookSchema.index({ title: 'text', author: 'text', category: 'text', isbn: 'text', bookId: 'text' });

module.exports = mongoose.model('Book', bookSchema);
