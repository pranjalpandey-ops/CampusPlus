const mongoose = require('mongoose');

const alumniSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    email: { type: String },
    graduationYear: { type: Number, required: true },
    branch: { type: String, required: true },
    currentCompany: { type: String, required: true },
    jobTitle: { type: String, required: true },
    location: { type: String, default: 'San Francisco, CA / Bengaluru' },
    avatar: { type: String, required: true },
    skills: [{ type: String }],
    achievements: [{ type: String }],
    bio: { type: String, required: true },
    linkedinUrl: { type: String, default: 'https://linkedin.com' },
    githubUrl: { type: String, default: 'https://github.com' },
    isFeatured: { type: Boolean, default: false },
    kudosCount: { type: Number, default: 342 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Alumni', alumniSchema);
