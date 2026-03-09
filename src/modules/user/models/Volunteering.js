const mongoose = require('mongoose');

const volunteeringSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    organization: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    period: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 2000 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Volunteering', volunteeringSchema);
