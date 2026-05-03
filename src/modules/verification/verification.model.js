const mongoose = require('mongoose');

const checklistItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, enum: ['success', 'warning', 'error', 'pending'], default: 'pending' },
  },
  { _id: false }
);

const historyItemSchema = new mongoose.Schema(
  {
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], required: true },
    note: { type: String, required: true },
    adminName: { type: String, required: true },
    date: { type: Date, default: Date.now }
  },
  { _id: false }
);

const verificationSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
    level: { type: String, enum: ['+ Full', 'Basic'], default: 'Basic' },
    checklist: {
      type: [checklistItemSchema],
      default: [
        { id: 'c1', label: 'Valid company email', description: 'Pending verification', status: 'pending' },
        { id: 'c2', label: 'Website exists & reachable', description: 'Pending verification', status: 'pending' },
        { id: 'c3', label: 'Documents uploaded', description: 'Pending verification', status: 'pending' },
        { id: 'c4', label: 'Industry matches description', description: 'Pending verification', status: 'pending' },
        { id: 'c5', label: 'No suspicious activity', description: 'Pending verification', status: 'pending' },
      ]
    },
    history: { type: [historyItemSchema], default: [] },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

// Format date for frontend
verificationSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
  }
});

module.exports = mongoose.model('Verification', verificationSchema);
