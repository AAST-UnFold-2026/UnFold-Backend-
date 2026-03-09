const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    school: { type: String, required: true, trim: true },
    degree: { type: String, default: '' },
    fieldOfStudy: { type: String, default: '' },
    startMonth: { type: String, default: '' },
    startYear: { type: String, default: '' },
    endMonth: { type: String, default: '' },
    endYear: { type: String, default: '' },
    grade: { type: String, default: '' },
    activities: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 2000 },
    skills: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Education', educationSchema);
