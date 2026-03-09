const mongoose = require('mongoose');

const certificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    organization: { type: String, required: true, trim: true },
    issueMonth: { type: String, default: '' },
    issueYear: { type: String, default: '' },
    expirationMonth: { type: String, default: '' },
    expirationYear: { type: String, default: '' },
    credentialId: { type: String, default: '' },
    credentialUrl: { type: String, default: '' },
    skills: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Certification', certificationSchema);
