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
    // Optional: add fields for student's submission (e.g., repo URL, notes)
    submissionUrl: {
      type: String,
      default: '',
    },
    feedback: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// Ensure a student can only apply once per task
applicationSchema.index({ taskId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
