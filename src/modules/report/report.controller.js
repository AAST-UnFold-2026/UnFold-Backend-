const mongoose = require('mongoose');
const Report = require('./report.model');
const User = require('../user/models/User');
const Task = require('../task/task.model');

// Generate random color for initials based on user ID or just a fixed set
const generateColor = (seedString) => {
  const colors = ['#F97316', '#3B82F6', '#10B981', '#EC4899', '#8B5CF6', '#06B6D4', '#EF4444', '#F59E0B', '#6366F1', '#A855F7'];
  let hash = 0;
  for (let i = 0; i < seedString.length; i++) {
    hash = seedString.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
};

const formatUserForReport = (user) => {
  if (!user) return null;
  const name = user.firstName + (user.lastName ? ` ${user.lastName}` : '');
  return {
    _id: user._id, // Used internally if needed
    name: name,
    email: user.email,
    initials: getInitials(name),
    color: generateColor(user._id.toString()),
    role: user.role === 'company' || user.role === 'company_member' ? 'company' : 'student'
  };
};

/**
 * Create a new report
 */
exports.createReport = async (req, res) => {
  try {
    const reporterId = req.user.id;
    const { reportedId, category, description, relatedTaskId, evidence = [] } = req.body;

    if (!reportedId || !category || !description) {
      return res.status(400).json({ error: 'validation_error', message: 'Reported ID, category, and description are required.' });
    }

    const reporter = await User.findById(reporterId);
    const reported = await User.findById(reportedId);

    if (!reporter || !reported) {
      return res.status(404).json({ error: 'not_found', message: 'User(s) not found.' });
    }

    // Determine type based on roles
    const reporterIsCompany = ['company', 'company_member'].includes(reporter.role);
    const reportedIsCompany = ['company', 'company_member'].includes(reported.role);
    
    let type = 'S→C';
    if (reporterIsCompany && !reportedIsCompany) type = 'C→S';
    else if (!reporterIsCompany && reportedIsCompany) type = 'S→C';
    else {
      // Default or fallback if S->S or C->C
      type = 'S→C';
    }

    // Optional: Determine priority based on category
    let priority = 'Medium';
    if (['Abuse', 'Unfair Rejection', 'Inactive Mentor'].includes(category)) priority = 'High';

    const report = new Report({
      reporterId,
      reportedId,
      type,
      category,
      priority,
      status: 'Open',
      description,
      relatedTaskId: relatedTaskId || null,
      evidence
    });

    await report.save();

    res.status(201).json({ success: true, report });
  } catch (err) {
    console.error('Report Creation Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Get all reports (Admin) with filtering and pagination
 */
exports.getReports = async (req, res) => {
  try {
    const { search, type, category, status, priority, page = 1, limit = 10 } = req.query;
    
    const filter = {};
    if (type && type !== 'All Types') filter.type = type;
    if (category && category !== 'All Categories') filter.category = category;
    if (status && status !== 'All Status') filter.status = status;
    if (priority && priority !== 'All Priority') filter.priority = priority;

    let query = Report.find(filter)
      .populate('reporterId', 'firstName lastName email role')
      .populate('reportedId', 'firstName lastName email role')
      .populate('relatedTaskId', 'title companyId creatorId')
      .sort({ createdAt: -1 });

    const reports = await query;

    // We do search filtering in memory here since we need to search populated fields (names)
    // For large datasets, this should be an aggregation pipeline or text index
    let filteredReports = reports;
    if (search) {
      const searchLower = search.toLowerCase();
      filteredReports = reports.filter(r => {
        const reporterName = r.reporterId ? `${r.reporterId.firstName} ${r.reporterId.lastName || ''}`.toLowerCase() : '';
        const reportedName = r.reportedId ? `${r.reportedId.firstName} ${r.reportedId.lastName || ''}`.toLowerCase() : '';
        const repId = r.reportId ? r.reportId.toLowerCase() : '';
        return reporterName.includes(searchLower) || reportedName.includes(searchLower) || repId.includes(searchLower);
      });
    }

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedReports = filteredReports.slice(startIndex, endIndex);

    // Format reports to match frontend expectations
    const formattedReports = await Promise.all(paginatedReports.map(async (r) => {
      const reportObj = r.toJSON();
      
      const reporterUser = formatUserForReport(r.reporterId);
      const reportedUser = formatUserForReport(r.reportedId);
      
      let relatedTaskFormatted = undefined;
      if (r.relatedTaskId) {
        // Find company name
        const companyUser = await User.findById(r.relatedTaskId.companyId);
        const mentorUser = await User.findById(r.relatedTaskId.creatorId);
        
        relatedTaskFormatted = {
          title: r.relatedTaskId.title,
          company: companyUser ? `${companyUser.firstName} ${companyUser.lastName || ''}`.trim() : 'Unknown Company',
          mentor: mentorUser ? `${mentorUser.firstName} ${mentorUser.lastName || ''}`.trim() : 'Unknown Mentor',
        };
      }

      return {
        id: reportObj.id,
        reporter: reporterUser,
        reported: reportedUser,
        type: reportObj.type,
        category: reportObj.category,
        priority: reportObj.priority,
        status: reportObj.status,
        date: new Date(reportObj.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        description: reportObj.description,
        relatedTask: relatedTaskFormatted,
        conversation: reportObj.conversation.map(c => ({
          ...c,
          time: new Date(c.time).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).toLowerCase()
        })),
        evidence: reportObj.evidence,
        adminNotes: reportObj.adminNotes
      };
    }));

    res.json({
      success: true,
      reports: formattedReports,
      totalCount: filteredReports.length,
      totalPages: Math.ceil(filteredReports.length / limit),
      currentPage: parseInt(page)
    });
  } catch (err) {
    console.error('Get Reports Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Get a single report by ID
 */
exports.getReportById = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('reporterId', 'firstName lastName email role')
      .populate('reportedId', 'firstName lastName email role')
      .populate('relatedTaskId', 'title companyId creatorId');

    if (!report) return res.status(404).json({ error: 'not_found', message: 'Report not found' });

    res.json({ success: true, report });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Update report status/priority/notes (Admin)
 */
exports.updateReport = async (req, res) => {
  try {
    const { status, priority, adminNotes } = req.body;
    
    const updateData = {};
    if (status) updateData.status = status;
    if (priority) updateData.priority = priority;
    if (adminNotes !== undefined) updateData.adminNotes = adminNotes;

    const report = await Report.findByIdAndUpdate(req.params.id, updateData, { new: true });
    
    if (!report) return res.status(404).json({ error: 'not_found', message: 'Report not found' });

    res.json({ success: true, report });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Add a message to the conversation
 */
exports.addConversationMessage = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'validation_error', message: 'Message is required' });

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'not_found', message: 'Report not found' });

    const user = req.user;
    const name = `${user.firstName} ${user.lastName || ''}`.trim();
    
    // Determine if the sender is the reported mentor
    let isMentor = false;
    if (report.relatedTaskId) {
      const task = await Task.findById(report.relatedTaskId);
      if (task && (task.creatorId.toString() === user._id.toString() || task.companyId.toString() === user._id.toString())) {
        isMentor = true;
      }
    }

    const newMessage = {
      sender: name + (isMentor ? ' (Mentor)' : ''),
      initials: getInitials(name),
      color: generateColor(user._id.toString()),
      message,
      time: new Date(),
      isMentor
    };

    report.conversation.push(newMessage);
    await report.save();

    res.json({ success: true, message: newMessage });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

/**
 * Get Report Statistics (Admin Dashboard Header)
 */
exports.getReportStats = async (req, res) => {
  try {
    const totalReports = await Report.countDocuments();
    const openReports = await Report.countDocuments({ status: 'Open' });
    const highPriority = await Report.countDocuments({ priority: 'High' });
    const resolvedReports = await Report.countDocuments({ status: 'Resolved' });

    res.json({
      success: true,
      stats: {
        totalReports,
        openReports,
        highPriority,
        resolvedReports
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
