const mongoose = require('mongoose');

const newsletterSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, maxlength: 200 },
    description: { type: String, default: '' },
    subscribers: { type: Number, default: 0 },
    frequency: { type: String, default: 'Monthly' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Newsletter', newsletterSchema);
