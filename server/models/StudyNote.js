const mongoose = require('mongoose');

const studyNoteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    department: { type: String, default: 'All Departments', trim: true },
    semester: { type: String, default: 'All Semesters', trim: true },
    description: { type: String, default: '', trim: true },
    fileName: { type: String, default: '' },
    storedFileName: { type: String, default: '' },
    storageKey: { type: String, default: '' },
    storageProvider: { type: String, enum: ['local', 's3'], default: 'local' },
    isPrivate: { type: Boolean, default: true },
    fileSize: { type: Number, default: 0 },
    mimeType: { type: String, default: '' },
    externalLink: { type: String, default: '', trim: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    facultyName: { type: String, default: '', trim: true },
    downloads: { type: Number, default: 0 },
  },
  { timestamps: true }
);

studyNoteSchema.index({ createdAt: -1, subject: 1, department: 1 });

module.exports = mongoose.model('StudyNote', studyNoteSchema);
