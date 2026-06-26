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
    application.reviewedAt = new Date();

    // ===== ACCEPTANCE WORKFLOW =====
    if (status === 'accepted') {
      const alreadyInTeam = project.teamMembers.find(
        (m) => String(m.userId) === String(application.studentId)
      );
      if (!alreadyInTeam) {
        const studentObj = await User.findById(application.studentId);
        const isFirstAcceptance = project.teamMembers.length === 0;

        // 1. Create GROUP CONVERSATION on first acceptance
        if (isFirstAcceptance && !project.conversationId) {
          const groupConv = new Conversation({
            type: 'group',
            name: `${project.title} - Team`,
            participants: [req.user.id, application.studentId],
            admins: [req.user.id],
            projectId: project._id,
          });
          await groupConv.save();
          project.conversationId = groupConv._id;
        }

        // 2. Create PRIVATE 1-on-1 conversation (mentor ↔ student)
        const privateConv = new Conversation({
          type: 'direct',
          name: `${studentObj.firstName} & ${(await User.findById(req.user.id)).firstName}`,
          participants: [req.user.id, application.studentId],
          admins: [req.user.id],
          projectId: project._id,
        });
        await privateConv.save();

        // 3. Add student to team with private conversation link
        const teamMember = {
          userId: application.studentId,
          role: application.desiredRole,
          privateConversationId: privateConv._id,
        };
        project.teamMembers.push(teamMember);

        // 3b. Also add student to the linked AgileProject's assignees so they appear in task assignment
        const { AgileProject } = require('../agile/agile.model');
        await AgileProject.findOneAndUpdate(
          { bigProjectId: project._id },
          { $addToSet: { assignees: application.studentId } }
        );

        // 4. Add to existing GROUP CONVERSATION participants
        if (project.conversationId) {
          await Conversation.findByIdAndUpdate(project.conversationId, {
            $addToSet: { participants: application.studentId },
          });

          // Send group welcome message
          const groupWelcomeText = `🎉 Welcome to the team, ${studentObj.firstName}! You've been officially accepted as ${application.desiredRole}. Check your private chat for onboarding details. Let's build something great! 🚀`;
          const groupWelcome = new Message({
            conversationId: project.conversationId,
            sender: req.user.id,
            content: groupWelcomeText,
            readBy: [req.user.id]
          });
          await groupWelcome.save();

          await Conversation.findByIdAndUpdate(project.conversationId, {
            lastMessage: { content: groupWelcomeText, sender: req.user.id, timestamp: new Date() }
          });

          if (req.io) {
            req.io.to(project.conversationId.toString()).emit('new_message', groupWelcome);
          }
        }

        // 5. Send PRIVATE welcome message with onboarding
        const privateWelcomeText = `👋 Hey ${studentObj.firstName}! Congratulations on joining ${project.title} as ${application.desiredRole}! Next Steps: 1. Review the project board at your dashboard. 2. Check assigned tasks in the Agile section. 3. Set up your dev environment per project guidelines. I'm here to support you throughout this journey. Let's make an impact together!`;
        const privateWelcome = new Message({
          conversationId: privateConv._id,
          sender: req.user.id,
          content: privateWelcomeText,
          readBy: [req.user.id]
        });
        await privateWelcome.save();

        await Conversation.findByIdAndUpdate(privateConv._id, {
          lastMessage: { content: privateWelcomeText, sender: req.user.id, timestamp: new Date() }
        });

        if (req.io) {
          req.io.to(privateConv._id.toString()).emit('new_message', privateWelcome);
        }

        // 6. Send Acceptance Email
        const emailHTML = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
            <h2 style="color: #4f46e5; text-transform: uppercase; letter-spacing: 2px;">🎉 Offer of Acceptance</h2>
            <p style="font-size: 16px; color: #333;">Dear <strong>${studentObj.firstName}</strong>,</p>
            <p style="font-size: 16px; color: #333;">Congratulations! You have been officially accepted into the Enterprise Big Project <strong>${project.title}</strong> as a <strong>${application.desiredRole}</strong>.</p>
            <p style="font-size: 16px; color: #333;"><strong>📱 Communication Channels:</strong></p>
            <ul style="font-size: 16px; color: #333;">
              <li><strong>Group Chat:</strong> Collaborate with the entire team</li>
              <li><strong>Private Chat:</strong> 1-on-1 discussions with your mentor</li>
            </ul>
            <p style="font-size: 16px; color: #333;">Your UnFold Dashboard has been unlocked. Please log in to access your Mission Control Workspace, view the Agile Sprint Board, and get started!</p>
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

        // 7. Auto-Add to Agile Project
        const agileProj = await AgileProject.findOne({ bigProjectId: project._id });
        if (agileProj && !agileProj.assignees.includes(application.studentId)) {
          agileProj.assignees.push(application.studentId);
          await agileProj.save();
        }
      }
    } 
    // ===== REJECTION WORKFLOW =====
    else if (status === 'rejected') {
      application.feedback = feedback || '';
      application.rejectionReason = feedback || 'Application did not meet requirements';

      const studentObj = await User.findById(application.studentId);

      const rejectionHTML = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
          <h2 style="color: #ef4444; text-transform: uppercase; letter-spacing: 2px;">Application Update</h2>
          <p style="font-size: 16px; color: #333;">Dear <strong>${studentObj.firstName}</strong>,</p>
          <p style="font-size: 16px; color: #333;">Thank you for your interest in the Enterprise Big Project <strong>${project.title}</strong>. After careful review, we've decided not to move forward with your application at this time.</p>
          ${feedback ? `<p style="font-size: 16px; color: #333;"><strong>Feedback:</strong> ${feedback}</p>` : ''}
          <p style="font-size: 16px; color: #333;">We encourage you to keep developing your skills and reapply in the future. Your dedication is valued!</p>
          <br/>
          <p style="font-size: 14px; color: #666;">Best of luck,<br/><strong>The UnFold Enterprise System</strong></p>
        </div>
      `;

      try {
        await sendEmail({
          email: studentObj.email,
          subject: `Application Status: ${project.title}`,
          message: `Thank you for applying to ${project.title}. Unfortunately, we've decided not to move forward at this time.`,
          html: rejectionHTML
        });
      } catch (emailErr) {
        console.error("Failed to send rejection email:", emailErr);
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

// ─── Activate project (updates group chat + marks active) ──────────────────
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

    // If group conversation doesn't exist yet, create it
    if (!project.conversationId) {
      const allParticipants = [
        req.user.id,
        ...project.teamMembers.map((m) => m.userId),
      ];

      const conversation = new Conversation({
        type: 'group',
        name: `${project.title} - Team`,
        participants: [...new Set(allParticipants.map(String))],
        admins: [req.user.id],
        projectId: project._id,
      });
      await conversation.save();
      project.conversationId = conversation._id;

      // Send project kickoff message
      const kickoffText = `🚀 Project Activated! Welcome to the official team workspace for ${project.title}. This is your central hub for collaboration, updates, and coordination. Let's build something amazing together! 💪`;
      const kickoffMessage = new Message({
        conversationId: conversation._id,
        sender: req.user.id,
        content: kickoffText,
        readBy: [req.user.id]
      });
      await kickoffMessage.save();

      await Conversation.findByIdAndUpdate(conversation._id, {
        lastMessage: { content: kickoffText, sender: req.user.id, timestamp: new Date() }
      });

      if (req.io) {
        req.io.to(conversation._id.toString()).emit('new_message', kickoffMessage);
      }
    }

    project.status = 'active';
    project.startDate = new Date();
    project.agileBoardState = 'active';
    await project.save();

    res.json({ message: 'Project activated', project, conversationId: project.conversationId });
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

// ─── Remove team member from project ──────────────────────────────────────────
exports.removeTeamMember = async (req, res) => {
  try {
    const { id, studentId } = req.params;
    const project = await BigProject.findById(id);
    if (!project) return res.status(404).json({ error: 'not_found' });

    const companyId = req.user.companyId || req.user.id;
    if (String(project.companyId) !== String(companyId)) {
      return res.status(403).json({ error: 'forbidden' });
    }

    const teamMember = project.teamMembers.find(m => String(m.userId) === String(studentId));
    if (!teamMember) return res.status(404).json({ error: 'member_not_found' });

    // Remove private conversation
    if (teamMember.privateConversationId) {
      await Conversation.findByIdAndDelete(teamMember.privateConversationId);
    }

    // Remove from team
    project.teamMembers = project.teamMembers.filter(m => String(m.userId) !== String(studentId));

    // Remove from agile project
    const agileProj = await AgileProject.findOne({ bigProjectId: project._id });
    if (agileProj) {
      agileProj.assignees = agileProj.assignees.filter(a => String(a) !== String(studentId));
      await agileProj.save();
    }

    // Remove from group conversation
    if (project.conversationId) {
      await Conversation.findByIdAndUpdate(project.conversationId, {
        $pull: { participants: studentId }
      });
    }

    await project.save();

    // Notify student
    const studentObj = await User.findById(studentId);
    const emailHTML = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
        <p style="font-size: 16px; color: #333;">Dear <strong>${studentObj.firstName}</strong>,</p>
        <p style="font-size: 16px; color: #333;">You have been removed from the project <strong>${project.title}</strong>. If this was unexpected, please contact your mentor.</p>
      </div>
    `;

    try {
      await sendEmail({
        email: studentObj.email,
        subject: `Project Update: ${project.title}`,
        message: `You have been removed from the project ${project.title}`,
        html: emailHTML
      });
    } catch (emailErr) {
      console.error("Failed to send removal email:", emailErr);
    }

    res.json({ message: 'Team member removed', project });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Reassign team member role ───────────────────────────────────────────────
exports.reassignTeamMemberRole = async (req, res) => {
  try {
    const { id, studentId } = req.params;
    const { newRole } = req.body;

    if (!newRole) return res.status(400).json({ error: 'missing_role', message: 'newRole is required' });

    const project = await BigProject.findById(id);
    if (!project) return res.status(404).json({ error: 'not_found' });

    const companyId = req.user.companyId || req.user.id;
    if (String(project.companyId) !== String(companyId)) {
      return res.status(403).json({ error: 'forbidden' });
    }

    const teamMember = project.teamMembers.find(m => String(m.userId) === String(studentId));
    if (!teamMember) return res.status(404).json({ error: 'member_not_found' });

    teamMember.role = newRole;
    await project.save();

    // Notify student
    const studentObj = await User.findById(studentId);
    if (teamMember.privateConversationId) {
      const roleChangeMsgText = `📝 Role Update: Your role has been changed to ${newRole}. This may come with new responsibilities. Let's discuss the details!`;
      const roleChangeMsg = new Message({
        conversationId: teamMember.privateConversationId,
        sender: req.user.id,
        content: roleChangeMsgText,
        readBy: [req.user.id]
      });
      await roleChangeMsg.save();

      await Conversation.findByIdAndUpdate(teamMember.privateConversationId, {
        lastMessage: { content: roleChangeMsgText, sender: req.user.id, timestamp: new Date() }
      });

      if (req.io) {
        req.io.to(teamMember.privateConversationId.toString()).emit('new_message', roleChangeMsg);
      }
    }

    res.json({ message: 'Role reassigned', project });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Complete project ───────────────────────────────────────────────────────
exports.completeProject = async (req, res) => {
  try {
    const { id } = req.params;
    const project = await BigProject.findById(id);
    if (!project) return res.status(404).json({ error: 'not_found' });

    const companyId = req.user.companyId || req.user.id;
    if (String(project.companyId) !== String(companyId)) {
      return res.status(403).json({ error: 'forbidden' });
    }

    // Calculate performance metrics
    const totalScore = project.teamMembers.reduce((sum, m) => sum + (m.performanceScore || 0), 0);
    const averagePerformance = project.teamMembers.length > 0 
      ? (totalScore / project.teamMembers.length) 
      : 0;
    const topPerformers = project.teamMembers
      .sort((a, b) => (b.performanceScore || 0) - (a.performanceScore || 0))
      .slice(0, 3)
      .map(m => m.userId);

    project.projectCompletionData = {
      completedAt: new Date(),
      totalScore,
      certificatesIssued: project.teamMembers.map(m => ({
        studentId: m.userId,
        certificateUrl: `/certificates/${project._id}/${m.userId}.pdf`,
        issuedAt: new Date(),
      })),
      performanceReport: {
        totalTasksCompleted: project.teamMembers.reduce((sum, m) => sum + (m.completedTasks || 0), 0),
        averagePerformance: Math.round(averagePerformance),
        topPerformers,
      },
    };

    project.status = 'completed';
    project.endDate = new Date();
    await project.save();

    // Send completion emails
    for (const member of project.teamMembers) {
      const studentObj = await User.findById(member.userId);
      const isTopPerformer = topPerformers.some(tp => String(tp) === String(member.userId));

      const completionHTML = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
          <h2 style="color: #10b981; text-transform: uppercase; letter-spacing: 2px;">🎓 Project Completed!</h2>
          <p style="font-size: 16px; color: #333;">Dear <strong>${studentObj.firstName}</strong>,</p>
          <p style="font-size: 16px; color: #333;">Congratulations! The project <strong>${project.title}</strong> has been successfully completed.</p>
          <p style="font-size: 16px; color: #333;"><strong>Your Performance:</strong> ${member.performanceScore}/100</p>
          ${isTopPerformer ? `<p style="font-size: 16px; color: #333; background: #10b981; padding: 10px; border-radius: 5px; color: white;"><strong>🏆 You were a TOP PERFORMER!</strong></p>` : ''}
          <p style="font-size: 16px; color: #333;">Your certificate has been issued and added to your profile. Check your dashboard for details!</p>
          <br/>
          <p style="font-size: 14px; color: #666;">Great work!<br/><strong>The UnFold Enterprise System</strong></p>
        </div>
      `;

      try {
        await sendEmail({
          email: studentObj.email,
          subject: `🎓 Project Completed: ${project.title}`,
          message: `Congratulations! The project ${project.title} has been completed.`,
          html: completionHTML
        });
      } catch (emailErr) {
        console.error("Failed to send completion email:", emailErr);
      }
    }

    // Send completion message to group chat
    if (project.conversationId) {
      const completeMsgText = `🎓 Project Completed! Excellent work, team! The project ${project.title} has been successfully completed. Certificates have been issued to all team members. Total Tasks Completed: ${project.projectCompletionData.performanceReport.totalTasksCompleted}. Average Performance: ${Math.round(averagePerformance)}/100. Thank you for your dedication and hard work! 🙌`;
      const completeMsg = new Message({
        conversationId: project.conversationId,
        sender: req.user.id,
        content: completeMsgText,
        readBy: [req.user.id]
      });
      await completeMsg.save();

      await Conversation.findByIdAndUpdate(project.conversationId, {
        lastMessage: { content: completeMsgText, sender: req.user.id, timestamp: new Date() }
      });

      if (req.io) {
        req.io.to(project.conversationId.toString()).emit('new_message', completeMsg);
      }
    }

    res.json({ message: 'Project completed', project });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// ─── Get team performance/progress ───────────────────────────────────────────
exports.getTeamProgress = async (req, res) => {
  try {
    const { id } = req.params;
    const project = await BigProject.findById(id)
      .populate('teamMembers.userId', 'firstName lastName avatarUrl');

    if (!project) return res.status(404).json({ error: 'not_found' });

    const totalPerformance = project.teamMembers.reduce((sum, m) => sum + (m.performanceScore || 0), 0);
    const avgPerformance = project.teamMembers.length > 0 ? (totalPerformance / project.teamMembers.length) : 0;

    const teamProgress = {
      projectId: project._id,
      projectTitle: project.title,
      status: project.status,
      teamSize: project.teamMembers.length,
      averagePerformance: Math.round(avgPerformance),
      totalTasksCompleted: project.teamMembers.reduce((sum, m) => sum + (m.completedTasks || 0), 0),
      teamMembers: project.teamMembers.map(m => ({
        userId: m.userId._id,
        name: `${m.userId.firstName} ${m.userId.lastName}`,
        avatar: m.userId.avatarUrl,
        role: m.role,
        performanceScore: m.performanceScore || 0,
        tasksCompleted: m.completedTasks || 0,
        tasksSubmitted: m.submittedTasks || 0,
        joinedAt: m.joinedAt,
      })),
      completionData: project.projectCompletionData || null,
    };

    res.json(teamProgress);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
