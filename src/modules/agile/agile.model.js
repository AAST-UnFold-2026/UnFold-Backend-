const mongoose = require('mongoose');

// --- Agile Project ---
const agileProjectSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bigProjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'BigProject' }, // Link to parent orchestrator
  key: { type: String, required: true, uppercase: true }, // e.g., 'QTE' for Quantum Trading Engine
  name: { type: String, required: true },
  description: { type: String },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['active', 'archived'], default: 'active' },
  assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

// --- Agile Sprint ---
const agileSprintSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'AgileProject', required: true },
  name: { type: String, required: true },
  goal: { type: String },
  startDate: { type: Date },
  endDate: { type: Date },
  status: { type: String, enum: ['planned', 'active', 'completed'], default: 'planned' }
}, { timestamps: true });

// --- Agile Epic ---
const agileEpicSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'AgileProject', required: true },
  name: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['todo', 'in_progress', 'done'], default: 'todo' },
  color: { type: String, default: '#6366f1' }
}, { timestamps: true });

// --- Agile Task ---
const agileTaskSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'AgileProject', required: true },
  sprintId: { type: mongoose.Schema.Types.ObjectId, ref: 'AgileSprint' },
  epicId: { type: mongoose.Schema.Types.ObjectId, ref: 'AgileEpic' },
  key: { type: String, required: true }, // e.g., 'QTE-12'
  title: { type: String, required: true },
  description: { type: String, default: '' },
  type: { type: String, enum: ['story', 'task', 'bug'], default: 'task' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  status: { type: String, enum: ['backlog', 'todo', 'in_progress', 'review', 'done'], default: 'backlog' },
  storyPoints: { type: Number, default: 0 },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tags: [String],
  dueDate: Date,
  submissionData: {
    status: { type: String, enum: ['not_submitted', 'submitted', 'approved', 'rejected'], default: 'not_submitted' },
    submittedAt: Date,
    submissionDescription: String,
    submissionAttachments: [String],
    reviewedAt: Date,
    reviewFeedback: String,
    isOverdue: Boolean,
  },
  notificationsSent: [{
    userId: mongoose.Schema.Types.ObjectId,
    type: { type: String, enum: ['assignment', 'deadline_warning', 'overdue', 'review_feedback'], default: 'assignment' },
    sentAt: { type: Date, default: Date.now },
  }],
  comments: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

// Indexes for performance
agileProjectSchema.index({ companyId: 1 });
agileTaskSchema.index({ projectId: 1, sprintId: 1, status: 1 });
agileTaskSchema.index({ assignee: 1 });

const AgileProject = mongoose.model('AgileProject', agileProjectSchema);
const AgileSprint = mongoose.model('AgileSprint', agileSprintSchema);
const AgileEpic = mongoose.model('AgileEpic', agileEpicSchema);
const AgileTask = mongoose.model('AgileTask', agileTaskSchema);

module.exports = { AgileProject, AgileSprint, AgileEpic, AgileTask };
