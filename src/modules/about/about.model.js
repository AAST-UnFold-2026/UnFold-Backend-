const mongoose = require('mongoose');

const teamMemberSchema = new mongoose.Schema({
  name: String,
  role: String,
  profession: String,
  initials: String,
  colorClass: String,
  skills: [String]
}, { _id: false });

const timelineSchema = new mongoose.Schema({
  commitHash: String,
  title: String,
  description: String
}, { _id: false });

const valueSchema = new mongoose.Schema({
  title: String,
  description: String
}, { _id: false });

const aboutSchema = new mongoose.Schema({
  mission: String,
  futureVision: String,
  engineers: [teamMemberSchema],
  timeline: [timelineSchema],
  values: [valueSchema],
  stats: {
    foundersCount: Number,
    engineersCount: Number,
    missionStatus: String,
    innovationLevel: String
  }
}, { timestamps: true });

module.exports = mongoose.model('About', aboutSchema);
