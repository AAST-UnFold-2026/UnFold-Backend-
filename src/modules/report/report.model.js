const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    sender: { type: String, required: true },
    initials: { type: String, default: '' },
    color: { type: String, default: '#6B7280' },
    message: { type: String, required: true },
    time: { type: Date, default: Date.now },
    isMentor: { type: Boolean, default: false },
  },
  { _id: false }
);

const evidenceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String, enum: ['image', 'pdf', 'link'], required: true },
    url: { type: String, default: '' },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    reportId: { type: String, unique: true },
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportedId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['S→C', 'C→S'], required: true },
    category: {
      type: String,
      enum: [
        'Unfair Rejection',
        'Inactive Mentor',
        'Plagiarism',
        'Task Too Difficult',
        'Abuse',
        'Other',
      ],
      required: true,
    },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    status: {
      type: String,
      enum: ['Open', 'In Review', 'Resolved', 'Rejected'],
      default: 'Open',
    },
    description: { type: String, required: true },
    relatedTaskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    conversation: { type: [chatMessageSchema], default: [] },
    evidence: { type: [evidenceSchema], default: [] },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

// Auto-generate reportId (e.g. RPT-001) before saving if it doesn't exist
reportSchema.pre('save', async function (next) {
  if (!this.reportId) {
    try {
      // Find the report with the highest ID by sorting on _id to ensure deterministic ordering even for rapid bulk inserts
      const lastReport = await this.constructor.findOne({}, { reportId: 1 }).sort({ _id: -1 });
      let nextNumber = 1;

      if (lastReport && lastReport.reportId && lastReport.reportId.startsWith('RPT-')) {
        const lastNumber = parseInt(lastReport.reportId.split('-')[1], 10);
        if (!isNaN(lastNumber)) {
          nextNumber = lastNumber + 1;
        }
      }

      this.reportId = `RPT-${String(nextNumber).padStart(3, '0')}`;
    } catch (error) {
      return next(error);
    }
  }
  next();
});

// Virtual for id mapping to make frontend integration easier
reportSchema.virtual('id').get(function () {
  return this.reportId || this._id.toHexString();
});

reportSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret.reportId || ret._id; // Preferred frontend mapping
    delete ret._id;
    delete ret.__v;
  }
});

// Indexes for faster filtering by admins
reportSchema.index({ status: 1, priority: 1 });
reportSchema.index({ type: 1 });
reportSchema.index({ category: 1 });

module.exports = mongoose.model('Report', reportSchema);
