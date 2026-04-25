const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, maxlength: 200 },
    date: { type: String, required: true },   // ISO date string
    time: { type: String, default: '' },
    location: { type: String, default: '' },  // address or stream URL
    attendees: { type: Number, default: 0 },
    isLive: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
