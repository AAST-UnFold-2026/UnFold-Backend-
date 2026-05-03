const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
    },
    companyName: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      minlength: 100,
    },
    careerField: {
      type: String,
      required: true,
      enum: [
        'Frontend Development',
        'Backend Development',
        'Full Stack Development',
        'AI & Machine Learning',
        'Data Analysis',
        'Cloud Engineering',
        'Mobile Development',
        'UI/UX Design',
        'Marketing',
      ],
    },
    storyPoints: {
      type: Number,
      required: true,
      enum: [1, 2, 3, 5, 8],
    },
    tags: {
      type: [String],
      default: [],
    },
    education: {
      type: String,
      default: '',
    },
    certifications: {
      type: String,
      default: '',
    },
    languages: {
      type: String,
      default: '',
    },
    linkedin: {
      type: String,
      default: '',
    },
    github: {
      type: String,
      default: '',
    },
    portfolio: {
      type: String,
      default: '',
    },
    irtDifficulty: {
      type: Number,
      default: 0,
    },
    rubric: [
      {
        criterion: { type: String, required: true },
        weight: { type: Number, required: true, min: 0, max: 100 },
        description: { type: String, required: true },
      },
    ],
    deadline: {
      type: Date,
      required: true,
    },
    duration: {
      type: String,
      default: '',
    },
    experienceLevel: {
      type: String,
      default: '',
    },
    workArrangement: {
      type: String,
      default: '',
    },
    compensation: {
      type: String,
      default: '',
    },
    mentorship: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'open', 'completed', 'rejected'],
      default: 'pending',
    },
    customFields: [
      {
        label: { type: String, required: true },
        fieldType: { type: String, enum: ['text', 'textarea', 'link', 'file'], required: true },
        required: { type: Boolean, default: true }
      }
    ]
  },
  { timestamps: true }
);

// Virtual for ID
taskSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

taskSchema.set('toJSON', {
  virtuals: true,
});

taskSchema.index({ careerField: 1, status: 1 });
taskSchema.index({ companyId: 1 });

module.exports = mongoose.model('Task', taskSchema);
