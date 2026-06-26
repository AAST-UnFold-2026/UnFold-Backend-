const mongoose = require('mongoose');
const Task = require('./task.model');
const Application = require('./application.model');
const User = require('../user/models/User');
const sendEmail = require('../../utils/email');

// Helper function to validate and convert ObjectId
const toObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ID format: ${id}`);
  }
  return new mongoose.Types.ObjectId(id);
};
const { checkAIContent } = require('./ai-checker.service');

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
    const { careerField, status, companyId, search, sort, page: pageIn, limit: limitIn, workspace, country, city, level } = req.query;
    const filter = {};
    if (careerField && careerField !== 'All') filter.careerField = careerField;
    if (status && status !== 'All') filter.status = status;
    if (companyId) filter.companyId = companyId;

    if (workspace) filter.workArrangement = workspace;
    if (country || city) {
      // Assuming location stores "City, Country" or just "Country"
      const locQuery = [];
      if (country) locQuery.push({ location: { $regex: country, $options: 'i' } });
      if (city) locQuery.push({ location: { $regex: city, $options: 'i' } });
      if (locQuery.length > 0) filter.$and = filter.$and ? [...filter.$and, { $or: locQuery }] : [{ $or: locQuery }];
    }

    if (level) {
      if (level === 'Easy') filter.storyPoints = { $lt: 3 };
      else if (level === 'Medium') filter.storyPoints = { $gte: 3, $lt: 8 };
      else if (level === 'Hard') filter.storyPoints = { $gte: 8 };
    }

    if (search) {
      const searchFilter = {
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { careerField: { $regex: search, $options: 'i' } }
        ]
      };
      filter.$and = filter.$and ? [...filter.$and, searchFilter] : [searchFilter];
    }

    const page = parseInt(pageIn) || 1;
    const limit = parseInt(limitIn) || 10;
    const skip = (page - 1) * limit;

    const total = await Task.countDocuments(filter);

    let query = Task.find(filter)
      .populate('companyId', 'firstName lastName avatarUrl')
      .skip(skip)
      .limit(limit)
      .lean();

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
        if (b.applicationsCount !== a.applicationsCount) {
          return b.applicationsCount - a.applicationsCount;
        }
        return b.storyPoints - a.storyPoints;
      });
    }

    res.json({
      tasks: enrichedTasks,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({
      error: 'server_error',
      message: err.message,
    });
  }
};

exports.getPlatformStats = async (req, res) => {
  try {
    const [tasksCount, studentsCount, companiesCount] = await Promise.all([
      Task.countDocuments({ status: 'open' }),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'company' })
    ]);

    res.json({
      tasks: tasksCount,
      students: studentsCount,
      companies: companiesCount
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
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

    const task = await Task.findById(req.params.id).populate('companyId', 'firstName lastName avatarUrl').lean();
    if (!task) {
      return res.status(404).json({
        error: 'not_found',
        message: 'Task not found',
      });
    }

    // Check if the current user has an application for this task
    if (req.user && req.user.role === 'student') {
      const application = await Application.findOne({
        taskId: task._id,
        studentId: req.user.id
      });
      if (application) {
        task.applicationStatus = application.status;
        task.submissionStatus = application.submissionStatus;
        task.feedback = application.feedback;
      }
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

exports.submitWork = async (req, res) => {
  try {
    const { submissionUrl, submissionText } = req.body;

    if (!submissionUrl && !submissionText) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Provide either a submission URL or pasted code.',
      });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'not_found', message: 'Application not found' });
    }

    if (application.studentId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'forbidden', message: 'Unauthorized' });
    }

    if (application.status !== 'Accepted') {
      return res.status(400).json({
        error: 'invalid_state',
        message: 'You can only submit work for accepted applications.',
      });
    }

    if (submissionUrl) application.submissionUrl = submissionUrl;
    if (submissionNotes) application.submissionNotes = submissionNotes;
    application.submissionStatus = 'Submitted';
    await application.save();

    res.json(application);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

exports.checkAI = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).populate('taskId');
    if (!application) {
      return res.status(404).json({ error: 'not_found', message: 'Application not found' });
    }

    const rootCompanyId = req.user.companyId || req.user.id;
    if (application.taskId.companyId.toString() !== rootCompanyId.toString()) {
      return res.status(403).json({ error: 'forbidden', message: 'Unauthorized' });
    }

    if (application.submissionStatus === 'not_submitted') {
      return res.status(400).json({
        error: 'invalid_state',
        message: 'Student has not submitted work yet.',
      });
    }

    const { aiPercentage, method } = await checkAIContent(
      application.submissionUrl,
      application.submissionText
    );

    application.aiCheckResult = { percentage: aiPercentage, checkedAt: new Date() };
    application.submissionStatus = 'Submitted';
    await application.save();

    const label = aiPercentage < 30 ? 'Low' : aiPercentage < 60 ? 'Medium' : 'High';
    res.json({ aiPercentage, label, method, checkedAt: application.aiCheckResult.checkedAt });
  } catch (err) {
    console.error('AI Check Error:', err);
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
    const rootCompanyId = (req.user.companyId || req.user.id).toString();
    if (application.taskId.companyId.toString() !== rootCompanyId) {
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

exports.updateSubmissionStatus = async (req, res) => {
  try {
    const { status, feedback } = req.body;

    // Validate submission status
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        error: 'validation_error',
        message: 'Invalid submission status. Must be Approved or Rejected.'
      });
    }

    // Validate application ID
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'invalid_id', message: 'Invalid application ID format' });
    }

    const applicationId = toObjectId(req.params.id);
    const application = await Application.findById(applicationId).populate('taskId');

    if (!application) {
      return res.status(404).json({ error: 'not_found', message: 'Application not found' });
    }

    // Auth check: User must belong to the company that owns the task
    const rootCompanyId = req.user.companyId || req.user.id;
    if (application.taskId.companyId.toString() !== rootCompanyId.toString()) {
      return res.status(403).json({ error: 'forbidden', message: 'Unauthorized to review this submission' });
    }

    // Update submission status and feedback
    application.submissionStatus = status;
    if (feedback !== undefined) {
      application.feedback = feedback;
    }

    await application.save();

    if (status === 'Approved' && application.studentId) {
      await User.findByIdAndUpdate(application.studentId, { $inc: { completedTasks: 1 } });
    }

    // ── Send Professional Email Notification to Student ──
    try {
      const isApproved = status === 'Approved';
      const subject = isApproved
        ? `Mission Accomplished: Your submission for "${application.taskId.title}" has been approved!`
        : `Action Required: Revision requested for "${application.taskId.title}"`;

      const statusColor = isApproved ? '#10b981' : '#f43f5e';
      const statusLabel = isApproved ? 'MISSION PASSED' : 'REVISION REQUIRED';

      const emailHtml = `
        <div style="background-color: #020617; padding: 40px 20px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #0f172a; border-radius: 32px; border: 1px solid #1e293b; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);">
            <!-- Header with Gradient -->
            <div style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 60px 40px; text-align: center;">
              <div style="display: inline-block; padding: 12px; background: rgba(255, 255, 255, 0.1); border-radius: 16px; margin-bottom: 20px;">
                <span style="font-size: 24px; font-weight: 900; color: #ffffff; letter-spacing: -0.05em; text-transform: uppercase;">U</span>
              </div>
              <h1 style="margin: 0; font-size: 32px; font-weight: 900; letter-spacing: -0.05em; text-transform: uppercase; color: #ffffff;">Mission Update</h1>
              <p style="margin: 12px 0 0; font-size: 11px; font-weight: 700; opacity: 0.8; letter-spacing: 0.5em; text-transform: uppercase; color: #ffffff;">Assessment Framework Alpha</p>
            </div>
            
            <!-- Content Section -->
            <div style="padding: 50px 40px;">
              <div style="margin-bottom: 32px;">
                <div style="display: inline-block; padding: 4px 12px; background-color: ${statusColor}10; border: 1px solid ${statusColor}30; border-radius: 8px; margin-bottom: 24px;">
                  <span style="font-size: 10px; font-weight: 900; color: ${statusColor}; letter-spacing: 0.2em; text-transform: uppercase;">${statusLabel}</span>
                </div>
                
                <h2 style="font-size: 24px; font-weight: 800; color: #ffffff; margin: 0 0 16px; letter-spacing: -0.025em;">Agent ${application.firstName},</h2>
                
                <p style="font-size: 16px; line-height: 1.6; color: #94a3b8; margin: 0;">
                  Your performance evaluation for the mission <strong style="color: #ffffff; text-decoration: underline; text-underline-offset: 4px;">"${application.taskId.title}"</strong> has been processed by the UnFold command center.
                </p>
              </div>
              
              <!-- Feedback Box (Glassmorphism inspired) -->
              <div style="background-color: rgba(30, 41, 59, 0.5); border: 1px solid #334155; border-radius: 24px; padding: 32px; margin-bottom: 40px; position: relative;">
                <div style="position: absolute; top: -10px; left: 32px; background: #6366f1; color: white; padding: 2px 10px; border-radius: 4px; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.1em;">
                  Mentor Directives
                </div>
                <p style="font-size: 15px; line-height: 1.7; color: #e2e8f0; margin: 0; font-family: 'Courier New', Courier, monospace; letter-spacing: -0.01em;">
                  "${feedback || 'Performance within expected parameters. No additional directives issued.'}"
                </p>
              </div>
              
              <!-- Action Button -->
              <div style="text-align: center; margin-bottom: 20px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/student/applied-tasks" 
                   style="display: inline-block; background: #ffffff; color: #020617; font-size: 12px; font-weight: 900; text-decoration: none; padding: 20px 48px; border-radius: 16px; text-transform: uppercase; letter-spacing: 0.2em; box-shadow: 0 10px 25px -5px rgba(255, 255, 255, 0.15);">
                  Return to Dashboard
                </a>
              </div>
            </div>
            
            <!-- Footer -->
            <div style="background-color: #020617; padding: 32px 40px; text-align: center; border-top: 1px solid #1e293b;">
              <p style="font-size: 10px; font-weight: 700; color: #475569; margin: 0; text-transform: uppercase; letter-spacing: 0.3em;">
                &copy; 2026 UnFold. Your career is a mission. Execute with precision.
              </p>
            </div>
          </div>
          
          <div style="margin-top: 32px; text-align: center;">
            <p style="font-size: 10px; color: #334155; max-width: 400px; margin: 0 auto; line-height: 1.5;">
              Security Notice: This is an encrypted automated transmission. If you did not authorize this mission, please report to the help center.
            </p>
          </div>
        </div>
      `;

      await sendEmail({
        email: application.email,
        subject,
        html: emailHtml,
        message: `Hello ${application.firstName}, your submission for "${application.taskId.title}" has been ${status.toLowerCase()}. Mentor Feedback: "${feedback}"`
      });
    } catch (emailErr) {
      console.error('Failed to send notification email:', emailErr);
    }

    res.json({
      message: `Submission ${status.toLowerCase()} successfully`,
      application
    });
  } catch (err) {
    console.error('updateSubmissionStatus Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
