const BigProject = require('./bigProject.model');
const { Conversation, Message } = require('../messaging/message.model');
const User = require('../user/models/User');
const { AgileProject } = require('../agile/agile.model');
const sendEmail = require('../../utils/email');

const PHASE2_THRESHOLD = 1; // Minimum completed tasks to unlock Phase 2

// ─── Create a Big Project (Company/Mentor) ───────────────────────────────────
exports.createBigProject = async (req, res) => {
  try {
    const companyId = req.user.companyId || req.user.id;
    const project = new BigProject({
      ...req.body,
      companyId,
      mentorId: req.user.id,
    });
    await project.save();

    // Auto-spawn Agile Project mapped to this Big Project
    const agileKey = req.body.title ? req.body.title.substring(0, 3).toUpperCase() : 'BGP';
    const agileProj = new AgileProject({
      companyId,
      bigProjectId: project._id,
      key: agileKey,
      name: req.body.title || 'Enterprise Project',
      lead: req.user.id,
      assignees: [req.user.id] // Lead is auto-assigned
    });
    await agileProj.save();

    res.status(201).json(project);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({ error: 'validation_error', message: messages.join(', ') });
    }
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── List Big Projects ───────────────────────────────────────────────────────
exports.getBigProjects = async (req, res) => {
  try {
    const query = {};

    if (req.user.role === 'student') {
      // Students only see projects in recruiting or active status
      query.status = { $in: ['recruiting', 'active'] };
    } else {
      // Company sees their own projects
      const companyId = req.user.companyId || req.user.id;
      query.companyId = companyId;
    }

    if (req.query.status) query.status = req.query.status;

    const projects = await BigProject.find(query)
      .populate('companyId', 'firstName lastName profileImage industry')
      .populate('mentorId', 'firstName lastName avatarUrl profileImage')
      .populate('teamMembers.userId', 'firstName lastName avatarUrl profileImage skills')
      .populate('applications.studentId', 'firstName lastName avatarUrl profileImage skills completedTasks')
      .sort({ createdAt: -1 });

    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Get single project details ──────────────────────────────────────────────
exports.getBigProjectById = async (req, res) => {
  try {
    const project = await BigProject.findById(req.params.id)
      .populate('companyId', 'firstName lastName profileImage industry overview')
      .populate('mentorId', 'firstName lastName avatarUrl profileImage')
      .populate('teamMembers.userId', 'firstName lastName avatarUrl profileImage skills')
      .populate('applications.studentId', 'firstName lastName avatarUrl profileImage skills completedTasks bio');

    if (!project) return res.status(404).json({ error: 'not_found' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Student applies for a Big Project ───────────────────────────────────────
exports.applyToBigProject = async (req, res) => {
  try {
    // Phase 2 gate check
    const student = await User.findById(req.user.id);
    if (!student || student.completedTasks < PHASE2_THRESHOLD) {
      return res.status(403).json({
        error: 'phase2_locked',
        message: `You need at least ${PHASE2_THRESHOLD} completed tasks to apply for big projects. Current: ${student?.completedTasks || 0}`,
      });
    }

    const project = await BigProject.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'not_found' });
    if (project.status !== 'recruiting') {
      return res.status(400).json({ error: 'not_recruiting', message: 'This project is not accepting applications' });
    }

    // Check if already applied
    const alreadyApplied = project.applications.find(
      (a) => String(a.studentId) === String(req.user.id)
    );
    if (alreadyApplied) {
      return res.status(400).json({ error: 'already_applied', message: 'You have already applied' });
    }

    project.applications.push({
      studentId: req.user.id,
      desiredRole: req.body.desiredRole,
      coverLetter: req.body.coverLetter || '',
    });

    await project.save();
    res.status(201).json({ message: 'Application submitted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Review application (Accept / Reject) ────────────────────────────────────
exports.reviewApplication = async (req, res) => {
  try {
    const { id, appId } = req.params;
    const { status, feedback } = req.body;

    const project = await BigProject.findById(id);
    if (!project) return res.status(404).json({ error: 'not_found' });

    const companyId = req.user.companyId || req.user.id;
    if (String(project.companyId) !== String(companyId)) {
      return res.status(403).json({ error: 'forbidden' });
    }

    const application = project.applications.id(appId);
    if (!application) return res.status(404).json({ error: 'application_not_found' });

    application.status = status;
    application.feedback = feedback || '';
    application.reviewedAt = new Date();

    // If accepted, add to team members and agile board
    if (status === 'accepted') {
      const alreadyInTeam = project.teamMembers.find(
        (m) => String(m.userId) === String(application.studentId)
      );
      if (!alreadyInTeam) {
        project.teamMembers.push({
          userId: application.studentId,
          role: application.desiredRole,
        });

        // 1. Send Actual Professional Email
        const studentObj = await User.findById(application.studentId);
        
        const emailHTML = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
            <h2 style="color: #4f46e5; text-transform: uppercase; letter-spacing: 2px;">Offer of Acceptance</h2>
            <p style="font-size: 16px; color: #333;">Dear <strong>${studentObj.firstName}</strong>,</p>
            <p style="font-size: 16px; color: #333;">Congratulations! You have been officially accepted into the Enterprise Big Project <strong>${project.title}</strong> as a <strong>${application.desiredRole}</strong>.</p>
            <p style="font-size: 16px; color: #333;">Your UnFold Dashboard has been unlocked. Please log in to access your Mission Control Workspace, view the Agile Sprint Board, and communicate with your mentor in the Group Chat.</p>
            <br/>
            <p style="font-size: 14px; color: #666;">Welcome to the team!<br/><strong>The UnFold Enterprise System</strong></p>
          </div>
        `;

        try {
          await sendEmail({
            email: studentObj.email,
            subject: `🎉 Offer of Acceptance: ${project.title}`,
            message: `Congratulations ${studentObj.firstName}! You have been accepted into the Enterprise Big Project as a ${application.desiredRole}.`,
            html: emailHTML
          });
        } catch (emailErr) {
          console.error("Failed to send acceptance email:", emailErr);
        }

        // 2. Auto-Add to Agile Project
        const agileProj = await AgileProject.findOne({ bigProjectId: project._id });
        if (agileProj && !agileProj.assignees.includes(application.studentId)) {
          agileProj.assignees.push(application.studentId);
          await agileProj.save();
        }

        // 3. Auto-Add to Group Chat & Send Welcome Message
        if (project.conversationId) {
          await Conversation.findByIdAndUpdate(project.conversationId, {
            $addToSet: { participants: application.studentId },
          });

          // Send an automated welcome message inside the group chat!
          const welcomeMessage = new Message({
            conversationId: project.conversationId,
            sender: req.user.id, // The mentor/company
            text: `🎉 Welcome to the team, ${studentObj.firstName}! You have been officially accepted as our ${application.desiredRole}. Let's get to work! 🚀`,
            readBy: [req.user.id]
          });
          await welcomeMessage.save();

          await Conversation.findByIdAndUpdate(project.conversationId, {
            lastMessage: welcomeMessage._id
          });

          if (req.io) {
            req.io.to(project.conversationId.toString()).emit('new_message', welcomeMessage);
          }
        }
      }
    }

    await project.save();

    const populated = await BigProject.findById(id)
      .populate('teamMembers.userId', 'firstName lastName avatarUrl profileImage skills')
      .populate('applications.studentId', 'firstName lastName avatarUrl profileImage skills completedTasks');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Activate project (creates group chat + marks active) ────────────────────
exports.activateProject = async (req, res) => {
  try {
    const project = await BigProject.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'not_found' });

    const companyId = req.user.companyId || req.user.id;
    if (String(project.companyId) !== String(companyId)) {
      return res.status(403).json({ error: 'forbidden' });
    }

    if (project.teamMembers.length === 0) {
      return res.status(400).json({ error: 'no_team', message: 'Add team members before activating' });
    }

    // Create group conversation for the team
    const allParticipants = [
      req.user.id,
      ...project.teamMembers.map((m) => m.userId),
    ];

    const conversation = new Conversation({
      type: 'group',
      name: project.title,
      participants: [...new Set(allParticipants.map(String))],
      admins: [req.user.id],
      projectId: project._id,
    });
    await conversation.save();

    project.conversationId = conversation._id;
    project.status = 'active';
    project.startDate = new Date();
    await project.save();

    res.json({ message: 'Project activated', project, conversationId: conversation._id });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Update Big Project ──────────────────────────────────────────────────────
exports.updateBigProject = async (req, res) => {
  try {
    const project = await BigProject.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'not_found' });

    const companyId = req.user.companyId || req.user.id;
    if (String(project.companyId) !== String(companyId)) {
      return res.status(403).json({ error: 'forbidden' });
    }

    const updated = await BigProject.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    )
      .populate('teamMembers.userId', 'firstName lastName avatarUrl profileImage skills')
      .populate('applications.studentId', 'firstName lastName avatarUrl profileImage skills completedTasks');

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Check Phase 2 eligibility ───────────────────────────────────────────────
exports.checkPhase2Status = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({
      completedTasks: user.completedTasks || 0,
      threshold: PHASE2_THRESHOLD,
      unlocked: (user.completedTasks || 0) >= PHASE2_THRESHOLD,
      progress: Math.min(100, Math.round(((user.completedTasks || 0) / PHASE2_THRESHOLD) * 100)),
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
