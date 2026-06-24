const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const profileProjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    repoUrl: { type: String, required: true, trim: true },
    deploymentUrl: { type: String, default: '', trim: true },
    topTechnology: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: false, trim: true, default: '' },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['student', 'professor', 'admin', 'company', 'company_member'], default: 'student' },
    status: { type: String, enum: ['active', 'inactive', 'suspended', 'pending'], default: 'active' },
    profileImage: { type: String, default: null },
    bio: { type: String, default: '', maxlength: 500 },
    title: { type: String, default: '', maxlength: 100 },
    location: { type: String, default: '' },
    phone: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    github: { type: String, default: '' },
    avatarUrl: { type: String, default: null },
    skills: { type: [String], default: [] },
    projects: { type: [profileProjectSchema], default: [] },
    completedTasks: { type: Number, default: 0 },
    // Company Profile Fields
    industry: { type: String, default: '' },
    overview: { type: String, default: '' },
    website: { type: String, default: '' },
    companySize: { type: String, default: '' },
    headquarters: { type: String, default: '' },
    specialties: { type: String, default: '' },
    cvUrl: { type: String, default: '' },
    // RBAC & Team Member Fields
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    companyRole: { type: String, default: '' },
    inviteToken: { type: String, default: null },
    inviteExpires: { type: Date, default: null },
    // Password Reset
    resetPasswordToken: { type: String, default: null, select: false },
    resetPasswordExpires: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Cascading delete
userSchema.pre('findOneAndDelete', async function (next) {
  const userId = this.getQuery()._id;
  try {
    const Education = mongoose.model('Education');
    const Experience = mongoose.model('Experience');
    const Certification = mongoose.model('Certification');
    const Course = mongoose.model('Course');
    const Volunteering = mongoose.model('Volunteering');
    const Language = mongoose.model('Language');
    const Military = mongoose.model('Military');

    await Promise.all([
      Education.deleteMany({ userId }),
      Experience.deleteMany({ userId }),
      Certification.deleteMany({ userId }),
      Course.deleteMany({ userId }),
      Volunteering.deleteMany({ userId }),
      Language.deleteMany({ userId }),
      Military.deleteMany({ userId }),
    ]);
    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model('User', userSchema);
