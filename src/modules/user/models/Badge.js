const mongoose = require('mongoose');

const badgeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    icon: { type: String, default: 'award' }, // lucide icon name
    category: { type: String, enum: ['skill', 'milestone', 'participation', 'soft_skill', 'project'], default: 'skill' },
    issuedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Badge', badgeSchema);
