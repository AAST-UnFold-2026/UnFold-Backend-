const mongoose = require('mongoose');

const militarySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { 
      type: String, 
      required: true, 
      enum: ['Completed', 'Exempted', 'Postponed'],
      trim: true 
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Military', militarySchema);
