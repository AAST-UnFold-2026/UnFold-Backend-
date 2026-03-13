const mongoose = require('mongoose');

const militarySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    branch: { type: String, required: true, trim: true },
    rank: { type: String, required: true, trim: true },
    role: { type: String, default: '' },
    startMonth: { type: String, default: '' },
    startYear: { type: String, default: '' },
    endMonth: { type: String, default: '' },
    endYear: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 3000 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Military', militarySchema);
