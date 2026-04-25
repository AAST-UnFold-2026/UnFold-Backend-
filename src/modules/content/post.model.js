const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 3000 },
    mediaLabel: { type: String, default: '' }, // e.g. "Photo", "Video", "Document"
  },
  { timestamps: true }
);

module.exports = mongoose.model('Post', postSchema);
