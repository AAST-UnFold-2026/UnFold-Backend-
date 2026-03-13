const mongoose = require('mongoose');

const languageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    language: { type: String, required: true, trim: true },
    proficiency: {
      type: String,
      enum: ['native', 'fluent', 'intermediate', 'basic'],
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Language', languageSchema);
