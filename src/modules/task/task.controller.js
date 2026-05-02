const mongoose = require('mongoose');
const Task = require('./task.model');
const Application = require('./application.model');
const User = require('../user/models/User');

// Helper function to validate and convert ObjectId
const toObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ID format: ${id}`);
  }
  return new mongoose.Types.ObjectId(id);
};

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
      duration = '', experienceLevel = '', workArrangement = '', compensation = '', mentorship = '',
      customFields = []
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

    const rootCompanyId = req.user.companyId || req.user.id;
    const task = await Task.create({
      companyId: rootCompanyId,
      creatorId: req.user.id, // Store who actually created it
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
      mentorship,
      customFields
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
    const { careerField, status, companyId, search, sort } = req.query;
    const filter = {};
    if (careerField && careerField !== 'All') filter.careerField = careerField;
    if (status && status !== 'All') filter.status = status;
    if (companyId) filter.companyId = companyId;
    
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { careerField: { $regex: search, $options: 'i' } }
      ];
    }

    let query = Task.find(filter).populate('companyId', 'firstName lastName avatarUrl').lean();

    // Database-level sorting for basic fields
    if (sort === 'newest') query = query.sort({ createdAt: -1 });
    else if (sort === 'oldest') query = query.sort({ createdAt: 1 });
    else if (sort === 'difficulty_high') query = query.sort({ storyPoints: -1 });
    else if (sort === 'difficulty_low') query = query.sort({ storyPoints: 1 });

    const tasks = await query;
    
    // Enrich with application counts
    let enrichedTasks = await Promise.all(tasks.map(async (task) => {
      const count = await Application.countDocuments({ taskId: new mongoose.Types.ObjectId(task._id) });
      return { ...task, applicationsCount: count || 0 };
    }));

    // Post-processing sort for 'impact' (calculated field)
    if (sort === 'impact') {
      enrichedTasks.sort((a, b) => {
        // Impact = volume (primary) + complexity (secondary)
        if (b.applicationsCount !== a.applicationsCount) {
          return b.applicationsCount - a.applicationsCount;
        }
        return b.storyPoints - a.storyPoints;
      });
    }

    res.json(enrichedTasks);
  } catch (err) {
    res.status(500).json({
      error: 'server_error',
      message: err.message,
    });
  }
};

exports.getTaskById = async (req, res) => {
  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        error: 'invalid_id',
        message: 'Invalid task ID format',
      });
    }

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

exports.updateTask = async (req, res) => {
  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        error: 'invalid_id',
        message: 'Invalid task ID format',
      });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'not_found', message: 'Task not found' });

    // Auth check: Admin or Company Owner
    const rootCompanyId = req.user.companyId || req.user.id;
    const isOwner = task.companyId.toString() === rootCompanyId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'forbidden', message: 'Unauthorized' });
    }

    if (req.body.rubric) {
      const totalWeight = req.body.rubric.reduce((sum, item) => sum + (item.weight || 0), 0);
      if (totalWeight !== 100) {
        return res.status(400).json({ error: 'validation_error', message: 'Total rubric weight must equal 100%' });
      }
    }

    if (req.body.storyPoints) {
      req.body.irtDifficulty = storyPointsToDifficulty[req.body.storyPoints] || 0;
    }

    const updatedTask = await Task.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true }).populate('companyId', 'firstName lastName avatarUrl');
    res.json(updatedTask);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.getAdminTasks = async (req, res) => {
  try {
    const { status, search, careerField } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status.toLowerCase();
    if (careerField && careerField !== 'All') filter.careerField = careerField;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const tasks = await Task.find(filter)
      .populate('companyId', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 })
      .lean();

    const enrichedTasks = await Promise.all(tasks.map(async (task) => {
      const appCount = await Application.countDocuments({ taskId: task._id });
      return { ...task, applicationsCount: appCount || 0 };
    }));

    res.json(enrichedTasks);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        error: 'invalid_id',
        message: 'Invalid task ID format',
      });
    }

    const { status } = req.body;
    if (!['pending', 'open', 'completed', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'validation_error', message: 'Invalid status' });
    }

    const task = await Task.findByIdAndUpdate(req.params.id, { status }, { new: true })
      .populate('companyId', 'firstName lastName avatarUrl');
      
    if (!task) return res.status(404).json({ error: 'not_found', message: 'Task not found' });

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        error: 'invalid_id',
        message: 'Invalid task ID format',
      });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        error: 'not_found',
        message: 'Task not found',
      });
    }

    // Auth check: Must be admin OR company owner/member
    const rootCompanyId = req.user.companyId || req.user.id;
    const isOwner = task.companyId.toString() === rootCompanyId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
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
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.warn(`Invalid taskId format: ${req.params.id}`);
      return res.status(400).json({
        error: 'invalid_id',
        message: 'Invalid task ID. Please ensure you are applying to a valid task.',
      });
    }

    const taskId = toObjectId(req.params.id);
    const studentId = req.user.id;
    const {
      firstName, lastName, email, phone, bio, cvUrl,
      linkedin, github, portfolio, yearsOfExperience, availability,
      education, experiences, certifications,
      customResponses = {}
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
      education,
      experiences,
      certifications,
      customResponses
    });

    res.status(201).json(application);
  } catch (err) {
    console.error('applyToTask Error:', err);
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

exports.getCompanyApplications = async (req, res) => {
  try {
    // Determine the root company ID (for both owners and members)
    const rootCompanyId = req.user.companyId || req.user.id;
    
    // Find all team members associated with this company (including the owner)
    const teamMembers = await User.find({ 
      $or: [
        { _id: rootCompanyId },
        { companyId: rootCompanyId }
      ]
    }).select('_id');
    
    const teamMemberIds = teamMembers.map(m => m._id);

    // Find all tasks created by ANY team member
    const tasks = await Task.find({ companyId: { $in: teamMemberIds } });
    const taskIds = tasks.map(t => t._id);

    // Find all applications for these tasks
    const applications = await Application.find({ taskId: { $in: taskIds } })
      .populate('taskId', 'title careerField')
      .populate('studentId', 'firstName lastName avatarUrl email linkedin github cvUrl bio phone')
      .sort({ createdAt: -1 });

    // Enrich with deep profile data if snapshot is incomplete
    const Education = require('../user/models/Education');
    const enrichedApplications = await Promise.all(applications.map(async (app) => {
      const appObj = app.toObject();
      const studentId = (appObj.studentId?._id || appObj.studentId);
      
      if (studentId) {
        const fallbackFields = ['firstName', 'lastName', 'email', 'phone', 'bio', 'cvUrl', 'linkedin', 'github'];
        const studentProfile = app.studentId && typeof app.studentId === 'object' ? app.studentId : null;
        
        for (const field of fallbackFields) {
          if (!appObj[field] && studentProfile && studentProfile[field]) {
            appObj[field] = studentProfile[field];
          }
        }

        if (!appObj.education) {
          const edu = await Education.findOne({ userId: studentId }).sort({ startYear: -1 });
          if (edu) {
            appObj.education = `${edu.degree} in ${edu.fieldOfStudy} @ ${edu.school}`;
          }
        }
      }
      return appObj;
    }));

    res.json(enrichedApplications);
  } catch (err) {
    console.error('getCompanyApplications Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.getTaskApplications = async (req, res) => {
  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.warn(`Invalid taskId format: ${req.params.id}`);
      return res.status(400).json({
        error: 'invalid_id',
        message: 'Invalid task ID. Please ensure you are accessing a valid task.',
      });
    }

    const taskId = toObjectId(req.params.id);
    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ error: 'not_found', message: 'Task not found' });

    // Check if user belongs to the company
    if (task.companyId.toString() !== (req.user.companyId || req.user.id)) {
      return res.status(403).json({ error: 'forbidden', message: 'Unauthorized' });
    }

    const applications = await Application.find({ taskId: taskId })
      .populate('studentId', 'firstName lastName avatarUrl email linkedin github cvUrl bio phone')
      .sort({ createdAt: -1 });

    // Enrich with deep profile data if snapshot is incomplete
    const Education = require('../user/models/Education');
    const enrichedApplications = await Promise.all(applications.map(async (app) => {
      const appObj = app.toObject();
      const studentId = (appObj.studentId?._id || appObj.studentId);
      
      if (studentId) {
        const fallbackFields = ['firstName', 'lastName', 'email', 'phone', 'bio', 'cvUrl', 'linkedin', 'github'];
        const studentProfile = app.studentId && typeof app.studentId === 'object' ? app.studentId : null;
        
        for (const field of fallbackFields) {
          if (!appObj[field] && studentProfile && studentProfile[field]) {
            appObj[field] = studentProfile[field];
          }
        }

        if (!appObj.education) {
          const edu = await Education.findOne({ userId: studentId }).sort({ startYear: -1 });
          if (edu) {
            appObj.education = `${edu.degree} in ${edu.fieldOfStudy} @ ${edu.school}`;
          }
        }
      }
      return appObj;
    }));

    res.json(enrichedApplications);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  try {
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        error: 'invalid_id',
        message: 'Invalid application ID format',
      });
    }

    const { status, feedback } = req.body;
    if (!['Accepted', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'validation_error', message: 'Invalid status' });
    }

    const applicationId = toObjectId(req.params.id);
    const application = await Application.findById(applicationId).populate('taskId');
    if (!application) return res.status(404).json({ error: 'not_found', message: 'Application not found' });

    // Auth check: Must be company owner or member of the same company
    if (application.taskId.companyId.toString() !== (req.user.companyId || req.user.id)) {
      return res.status(403).json({ error: 'forbidden', message: 'Unauthorized' });
    }

    application.status = status;
    if (feedback) application.feedback = feedback;
    await application.save();

    res.json(application);
  } catch (err) {
    console.error('updateApplicationStatus Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.submitTask = async (req, res) => {
  try {
    const { submissionUrl, submissionNotes } = req.body;
    const studentId = req.user.id;
    const taskId = req.params.id;

    // Validate inputs
    if (!submissionUrl || !submissionUrl.trim()) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Submission URL is required',
      });
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({
        error: 'invalid_id',
        message: 'Invalid task ID format',
      });
    }

    // Find the application record
    const application = await Application.findOne({
      taskId: toObjectId(taskId),
      studentId: toObjectId(studentId),
    }).populate('taskId');

    if (!application) {
      return res.status(404).json({
        error: 'not_found',
        message: 'Application not found. You must be accepted to this task.',
      });
    }

    // Check if student is accepted
    if (application.status !== 'Accepted') {
      return res.status(403).json({
        error: 'forbidden',
        message: 'You must be accepted to submit a task',
      });
    }

    // Update submission details
    application.submissionUrl = submissionUrl.trim();
    application.submissionNotes = submissionNotes || '';
    application.submissionStatus = 'Submitted';
    application.submittedAt = new Date();

    await application.save();

    res.json({
      message: 'Task submitted successfully',
      application,
    });
  } catch (err) {
    console.error('submitTask Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
