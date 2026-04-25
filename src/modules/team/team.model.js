const mongoose = require('mongoose');

const teamMemberSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fullName:  { type: String, required: true, trim: true },
    email:     { type: String, required: true, trim: true, lowercase: true },
    role:      {
      type: String,
      required: true,
      enum: ['ceo', 'recruiter', 'mentor', 'technical_lead', 'hr_manager', 'product_manager', 'engineering_manager', 'designer'],
    },
    customTitle: { type: String, default: '' },   // e.g. "Senior Technical Lead"
    department:  { type: String, default: '' },   // e.g. "Engineering"
    phone:       { type: String, default: '' },
    linkedIn:    { type: String, default: '' },
    status:      { type: String, enum: ['active', 'pending', 'inactive'], default: 'active' },
    avatarInitials: { type: String, default: '' },
  },
  { timestamps: true }
);

// compound index so same person can't be added twice to same company
teamMemberSchema.index({ companyId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('TeamMember', teamMemberSchema);
