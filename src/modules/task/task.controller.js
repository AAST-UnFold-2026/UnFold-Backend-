const Task = require('./task.model');
const Application = require('./application.model');

const storyPointsToDifficulty = {
  1: -2,
  2: -1,
  3: 0,
  5: 1,
  8: 2,
};

exports.createTask = async (req, res) => {
  try {
    const {
      title, description, careerField, storyPoints, tags, rubric, deadline,
      education = '', certifications = '', languages = '', linkedin = '', github = '', portfolio = '',
      duration = '', experienceLevel = '', workArrangement = '', compensation = '', mentorship = ''
    } = req.body;

    // Validate rubric total weight
    if (!rubric || !Array.isArray(rubric)) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Rubric is required and must be an array',
      });
    }

    const totalWeight = rubric.reduce((sum, item) => sum + (item.weight || 0), 0);
    if (totalWeight !== 100) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Total rubric weight must equal 100%',
      });
    }

    const irtDifficulty = storyPointsToDifficulty[storyPoints] || 0;

    const task = await Task.create({
      companyId: req.user.id,
      title,
      description,
      careerField,
      storyPoints,
      tags,
      rubric,
      deadline,
      irtDifficulty,
      education,
      certifications,
      languages,
      linkedin,
      github,
      portfolio,
      duration,
      experienceLevel,
      workArrangement,
      compensation,
      mentorship
    });

    res.status(201).json(task);
  } catch (err) {
    console.error('Task Creation Error:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        error: 'validation_error',
        message: Object.values(err.errors).map((e) => e.message).join(', '),
      });
    }
    res.status(500).json({
      error: 'server_error',
      message: err.message,
    });
  }
};

exports.getTasks = async (req, res) => {
  try {
    const { careerField, status, companyId } = req.query;
    const filter = {};
    if (careerField) filter.careerField = careerField;
    if (status) filter.status = status;
    if (companyId) filter.companyId = companyId;

    const tasks = await Task.find(filter).populate('companyId', 'firstName lastName avatarUrl');
    res.json(tasks);
  } catch (err) {
    res.status(500).json({
      error: 'server_error',
      message: err.message,
    });
  }
};

exports.getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('companyId', 'firstName lastName avatarUrl');
    if (!task) {
      return res.status(404).json({
        error: 'not_found',
        message: 'Task not found',
      });
    }
    res.json(task);
  } catch (err) {
    res.status(500).json({
      error: 'server_error',
      message: err.message,
    });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        error: 'not_found',
        message: 'Task not found',
      });
    }

    // Only the company that created the task can delete it
    if (task.companyId.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'forbidden',
        message: 'You are not authorized to delete this task',
      });
    }

    await task.deleteOne();
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({
      error: 'server_error',
      message: err.message,
    });
  }
};

exports.applyToTask = async (req, res) => {
  try {
    const taskId = req.params.id;
    const studentId = req.user.id;
    const {
      firstName, lastName, email, phone, bio, cvUrl,
      linkedin, github, portfolio, yearsOfExperience, availability
    } = req.body;

    if (!firstName || !lastName || !email) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'First name, last name, and email are required for the application.',
      });
    }

    // Check if task exists
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        error: 'not_found',
        message: 'Task not found',
      });
    }

    // Check if already applied
    const existing = await Application.findOne({ taskId, studentId });
    if (existing) {
      return res.status(400).json({
        error: 'already_applied',
        message: 'You have already applied for this task',
      });
    }

    const application = await Application.create({
      taskId,
      studentId,
      firstName,
      lastName,
      email,
      phone,
      bio,
      cvUrl,
      linkedin,
      github,
      portfolio,
      yearsOfExperience,
      availability,
    });

    res.status(201).json(application);
  } catch (err) {
    res.status(500).json({
      error: 'server_error',
      message: err.message,
    });
  }
};

exports.getAppliedTasks = async (req, res) => {
  try {
    const studentId = req.user.id;
    const applications = await Application.find({ studentId })
      .populate({
        path: 'taskId',
        populate: { path: 'companyId', select: 'firstName lastName avatarUrl' }
      })
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (err) {
    res.status(500).json({
      error: 'server_error',
      message: err.message,
    });
  }
};
