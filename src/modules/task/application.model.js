const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected'],
      default: 'Pending',
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    // Captured student details at time of application
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String },
    bio: { type: String },
    cvUrl: { type: String },
    // Professional Links & Metadata
    linkedin: { type: String },
    github: { type: String },
    portfolio: { type: String },
    yearsOfExperience: { type: Number },
    availability: { type: String },
    // Optional: add fields for student's submission (e.g., repo URL, notes)
    submissionUrl: {
      type: String,
      default: '',
    },
    submissionNotes: {
      type: String,
      default: '',
    },
    submissionStatus: {
      type: String,
      enum: ['Not Started', 'In Progress', 'Submitted', 'Approved', 'Rejected'],
      default: 'Not Started',
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    education: { type: String },
    experiences: [
      {
        role: String,
        company: String,
        duration: String,
        description: String,
        skills: [String]
      }
    ],
    certifications: [
      {
        name: String,
        status: String
      }
    ],
    feedback: {
      type: String,
      default: '',
    },
    customResponses: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {}
    },
    submissionText: {
      type: String,
      default: '',
    },
    submissionStatus: {
      type: String,
      enum: ['not_submitted', 'submitted', 'reviewed'],
      default: 'not_submitted',
    },
    aiCheckResult: {
      percentage: { type: Number },
      checkedAt: { type: Date },
    },
  },
  { timestamps: true }
);

// Ensure a student can only apply once per task
applicationSchema.index({ taskId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
