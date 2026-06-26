const mongoose = require('mongoose');

const roleSlotSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['frontend', 'backend', 'devops', 'fullstack', 'mobile', 'data', 'qa', 'design', 'other'],
      required: true,
    },
    count: {
      type: Number,
      required: true,
      min: 1,
    },
    skills: [String],
    description: {
      type: String,
      default: '',
    },
    tasks: {
      type: [String],
      default: [],
    },
    responsibilities: {
      type: String,
      default: '',
    },
    learningOutcomes: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    desiredRole: {
      type: String,
      required: true,
    },
    coverLetter: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    feedback: {
      type: String,
      default: '',
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedAt: Date,
    rejectionReason: {
      type: String,
      default: '',
    },
  },
  { _id: true }
);

const teamMemberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    privateConversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      default: null,
    },
    performanceScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    submittedTasks: {
      type: Number,
      default: 0,
    },
    completedTasks: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const bigProjectSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    techStack: [String],
    requiredRoles: [roleSlotSchema],
    maxTeamSize: {
      type: Number,
      default: 10,
    },
    status: {
      type: String,
      enum: ['draft', 'recruiting', 'active', 'completed', 'archived'],
      default: 'draft',
    },
    applications: [applicationSchema],
    teamMembers: [teamMemberSchema],
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      default: null,
    },
    applicationDeadline: Date,
    startDate: Date,
    endDate: Date,
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'intermediate',
    },
    tags: [String],
    projectTarget: {
      type: String,
      default: '',
    },
    benefits: {
      type: [String],
      default: [],
    },
    scoreReward: {
      type: Number,
      default: 0,
    },
    badgeReward: {
      type: String, // Can be a URL to an image or an identifier
      default: null,
    },
    certificateReward: {
      type: Boolean,
      default: false,
    },
    agileBoardState: {
      type: String,
      enum: ['uninitialized', 'active', 'completed'],
      default: 'uninitialized',
    },
    projectCompletionData: {
      completedAt: Date,
      totalScore: {
        type: Number,
        default: 0,
      },
      certificatesIssued: [{
        studentId: mongoose.Schema.Types.ObjectId,
        certificateUrl: String,
        issuedAt: {
          type: Date,
          default: Date.now,
        },
      }],
      performanceReport: {
        totalTasksCompleted: Number,
        averagePerformance: Number,
        topPerformers: [mongoose.Schema.Types.ObjectId],
      },
    },
  },
  { timestamps: true }
);

bigProjectSchema.index({ companyId: 1, status: 1 });
bigProjectSchema.index({ status: 1, createdAt: -1 });
bigProjectSchema.index({ 'applications.studentId': 1 });
bigProjectSchema.index({ 'teamMembers.userId': 1 });

module.exports = mongoose.model('BigProject', bigProjectSchema);
