const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    repoUrl: { type: String, default: '', trim: true },
    deploymentUrl: { type: String, default: '', trim: true },
    topTechnology: { type: String, default: '', trim: true },
    source: { type: String, enum: ['workspace', 'profile'], default: 'workspace' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['owner', 'collaborator', 'viewer'], default: 'collaborator' },
      },
    ],
    status: { type: String, enum: ['planning', 'in-progress', 'completed', 'on-hold'], default: 'planning' },
    dueDate: { type: Date },
    tags: [String],
    attachments: [{ filename: String, url: String, uploadedAt: { type: Date, default: Date.now } }],
    progress: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true }
);

projectSchema.index({ owner: 1, status: 1 });
module.exports = mongoose.model('Project', projectSchema);
