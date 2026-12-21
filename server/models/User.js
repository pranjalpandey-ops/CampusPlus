const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    enrollmentNo: { type: String, required: true, unique: true, uppercase: true, trim: true },
    branch: { type: String, default: 'Computer Science & Engineering' },
    year: { type: String, default: '3rd Year (Class of 2026)' },
    phone: { type: String, default: '+91 98765 43210' },
    role: {
      type: String,
      enum: [
        'student',
        'teacher',
        'librarian',
        'canteen_owner',
        'club_admin',
        'club_sub_admin',
        'super_admin',
        'alumni'
      ],
      default: 'student',
    },
    // Entity associations for strict RBAC data isolation
    canteenId: { type: mongoose.Schema.Types.ObjectId, ref: 'Canteen' },
    canteenName: { type: String },
    canteenSlug: { type: String },
    
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: 'Club' },
    clubName: { type: String },
    clubSlug: { type: String },
    
    // Sub-Admin Granular Permissions
    subAdminPermissions: {
      canManageMembers: { type: Boolean, default: true },
      canManageUpdates: { type: Boolean, default: true },
      canManageClubInfo: { type: Boolean, default: false },
      canViewReports: { type: Boolean, default: true },
    },
    
    avatar: {
      type: String,
      default: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300',
    },
    bio: { type: String, default: 'Campus+ Member' },
    accessTier: { type: String, default: 'Standard Campus Member' },
    quickPassId: { type: String, default: () => 'CP-' + Math.floor(1000 + Math.random() * 9000) },
    mealCredits: { type: Number, default: 640 },
    activeStatus: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
