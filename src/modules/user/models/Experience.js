const mongoose = require('mongoose');

const experienceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    employmentType: { type: String, default: '' },
    location: { type: String, default: '' },
    startMonth: { type: String, default: '' },
    startYear: { type: String, default: '' },
    endMonth: { type: String, default: '' },
    endYear: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 3000 },
    skills: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Experience', experienceSchema);
