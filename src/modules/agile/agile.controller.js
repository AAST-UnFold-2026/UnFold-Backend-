const { AgileProject, AgileSprint, AgileEpic, AgileTask } = require('./agile.model');
const BigProject = require('../big-project/bigProject.model');
const { Conversation, Message } = require('../messaging/message.model');
const sendEmail = require('../../utils/email');

exports.getAllTasks = async (req, res, next) => {
  try {
    const { bigProjectId, projectId, status, assignee } = req.query;
    let query = {};

    if (bigProjectId) {
      // Find the agile project associated with this big project
      const agileProj = await AgileProject.findOne({ bigProjectId });
      if (agileProj) {
        query.projectId = agileProj._id;
      } else {
        return res.json({ tasks: [] });
      }
    }

    if (projectId) query.projectId = projectId;
    if (status) query.status = status;
    if (assignee) query.assignee = assignee;

    const tasks = await AgileTask.find(query)
      .populate('assignee', 'firstName lastName profileImage avatarUrl email')
      .populate('projectId', 'name key');

    res.json({ tasks });
  } catch (err) {
    next(err);
  }
};

// --- PROJECTS ---
exports.getProjects = async (req, res, next) => {
  try {
    const isStudent = req.user.role === 'student';
    let query = {};
    if (isStudent) {
      query.assignees = req.user.id;
    } else {
      query.companyId = req.user.companyId || req.user.id;
    }

    const projects = await AgileProject.find(query).populate('assignees', 'firstName lastName profileImage avatarUrl');
    res.json(projects);
  } catch (err) {
    next(err);
  }
};

exports.getProjectById = async (req, res, next) => {
  try {
    const project = await AgileProject.findById(req.params.projectId).populate('assignees', 'firstName lastName profileImage avatarUrl');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json(project);
  } catch (err) {
    next(err);
  }
};

exports.createProject = async (req, res, next) => {
  try {
    const companyId = req.user.companyId || req.user.id;
    const project = new AgileProject({
      ...req.body,
      companyId,
      lead: req.user.id,
      assignees: [req.user.id] // Company lead is initially in
    });
    await project.save();
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
};

// --- SPRINTS ---
exports.getSprints = async (req, res, next) => {
  try {
    const sprints = await AgileSprint.find({ projectId: req.params.projectId });
    res.json(sprints);
  } catch (err) {
    next(err);
  }
};

exports.createSprint = async (req, res, next) => {
  try {
    const sprint = new AgileSprint({
      ...req.body,
      projectId: req.params.projectId
    });
    await sprint.save();
    if (req.io) req.io.emit('agile:sprint_created', sprint);
    res.status(201).json(sprint);
  } catch (err) {
    next(err);
  }
};

exports.updateSprint = async (req, res, next) => {
  try {
    const oldSprint = await AgileSprint.findById(req.params.sprintId);
    const sprint = await AgileSprint.findByIdAndUpdate(req.params.sprintId, req.body, { new: true });
    
    if (req.io) req.io.emit('agile:sprint_updated', sprint);

    // If sprint is activated, send Sprint Kickoff Email to assignees
    if (oldSprint && oldSprint.status !== 'active' && req.body.status === 'active') {
       // Find tasks in sprint
       const tasks = await AgileTask.find({ sprintId: sprint._id }).populate('assignee');
       
       // Group tasks by assignee email
       const tasksByAssignee = {};
       tasks.forEach(task => {
         if (task.assignee && task.assignee.email) {
            if (!tasksByAssignee[task.assignee.email]) {
               tasksByAssignee[task.assignee.email] = {
                 user: task.assignee,
                 tasks: []
               };
            }
            tasksByAssignee[task.assignee.email].tasks.push(task);
         }
       });

       // Send email to each assignee
       for (const email in tasksByAssignee) {
          const { user, userTasks } = { user: tasksByAssignee[email].user, userTasks: tasksByAssignee[email].tasks };
          
          let tasksTableRows = userTasks.map(t => `
            <tr>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; color: #4f46e5; font-weight: 600;">${t.key || 'TASK'}</td>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; color: #1e293b;">${t.title}</td>
              <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">
                <span style="background: ${t.priority === 'high' ? '#fee2e2' : t.priority === 'low' ? '#f1f5f9' : '#fef9c3'}; color: ${t.priority === 'high' ? '#b91c1c' : t.priority === 'low' ? '#475569' : '#854d0e'}; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; text-transform: uppercase;">${t.priority}</span>
              </td>
            </tr>
          `).join('');

          const emailHTML = `
            <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 650px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
              <!-- Header -->
              <div style="background: linear-gradient(135deg, #1e1b4b 0%, #4338ca 100%); padding: 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">Sprint Kickoff: ${sprint.name}</h1>
                <p style="color: #c7d2fe; margin: 10px 0 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">UnFold Enterprise Orchestrator</p>
              </div>
              
              <!-- Body -->
              <div style="padding: 40px 30px;">
                <p style="font-size: 16px; color: #334155; margin-bottom: 20px;">Dear <strong>${user.firstName}</strong>,</p>
                <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 30px;">
                  This is an automated notification to inform you that the sprint <strong>${sprint.name}</strong> has officially commenced. You have been assigned <strong>${userTasks.length} task(s)</strong> for the duration of this iteration. Please review your active backlog below:
                </p>
                
                <!-- Task Table -->
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 14px;">
                  <thead>
                    <tr style="background-color: #f8fafc; text-align: left;">
                      <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Key</th>
                      <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">User Story</th>
                      <th style="padding: 12px; border-bottom: 2px solid #cbd5e1; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tasksTableRows}
                  </tbody>
                </table>
                
                <!-- Call to Action -->
                <div style="text-align: center; margin-top: 40px;">
                  <a href="http://localhost:3000/company/management" style="background-color: #4f46e5; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px; display: inline-block;">Access Agile Workspace</a>
                </div>
              </div>
              
              <!-- Footer -->
              <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0; color: #94a3b8; font-size: 12px;">This is an automated system notification from the UnFold Platform Mesh. Do not reply to this email.</p>
              </div>
            </div>
          `;

          try {
            await sendEmail({
              email: email,
              subject: `🚀 [Sprint Active] Action Required: ${userTasks.length} Task(s) Assigned in ${sprint.name}`,
              message: `The sprint ${sprint.name} has started. You have ${userTasks.length} task(s).`,
              html: emailHTML
            });
          } catch (err) {
            console.error("Failed to send sprint kickoff email", err);
          }
       }
    }

    res.json(sprint);
  } catch (err) {
    next(err);
  }
};

// --- EPICS ---
exports.getEpics = async (req, res, next) => {
  try {
    const epics = await AgileEpic.find({ projectId: req.params.projectId });
    res.json(epics);
  } catch (err) {
    next(err);
  }
};

exports.createEpic = async (req, res, next) => {
  try {
    const epic = new AgileEpic({
      ...req.body,
      projectId: req.params.projectId
    });
    await epic.save();
    if (req.io) req.io.emit('agile:epic_created', epic);
    res.status(201).json(epic);
  } catch (err) {
    next(err);
  }
};

// --- TASKS ---
exports.getTasks = async (req, res, next) => {
  try {
    const tasks = await AgileTask.find({ projectId: req.params.projectId }).populate('assignee', 'firstName lastName profileImage avatarUrl');
    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

exports.createTask = async (req, res, next) => {
  try {
    const project = await AgileProject.findById(req.params.projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Generate Key (e.g. QTE-15)
    const taskCount = await AgileTask.countDocuments({ projectId: project._id });
    const key = `${project.key}-${taskCount + 1}`;

    const task = new AgileTask({
      ...req.body,
      projectId: req.params.projectId,
      key,
      reporter: req.user.id
    });
    await task.save();
    const populatedTask = await task.populate('assignee', 'firstName lastName profileImage avatarUrl');
    
    if (req.io) req.io.emit('agile:task_created', populatedTask);
    res.status(201).json(populatedTask);
  } catch (err) {
    next(err);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const oldTask = await AgileTask.findById(req.params.taskId);
    if (!oldTask) return res.status(404).json({ message: 'Task not found' });

    const isNewAssignee = req.body.assignee && String(oldTask.assignee) !== String(req.body.assignee);

    const task = await AgileTask.findByIdAndUpdate(req.params.taskId, req.body, { new: true })
      .populate('assignee', 'firstName lastName email profileImage avatarUrl')
      .populate('projectId');
    
    // Emit websocket update for real-time board sync
    if (req.io) {
      req.io.emit('agile:task_updated', task);
    }

    if (isNewAssignee && task.assignee && task.assignee.email) {
      // Find the BigProject and get private conversation
      const agileProj = await AgileProject.findById(task.projectId._id);
      if (agileProj) {
        const bigProj = await BigProject.findOne({ _id: agileProj.bigProjectId });
        if (bigProj) {
          // Find the team member with this assignee to get their private conversation
          const teamMember = bigProj.teamMembers.find(m => String(m.userId) === String(task.assignee._id));
          
          if (teamMember && teamMember.privateConversationId) {
            // Send message to private chat
            const assignmentMsgText = `New Task Assignment: ${task.key}: ${task.title}. ${task.description ? `Description: ${task.description}. ` : ''}Priority: ${task.priority.toUpperCase()}. ${task.dueDate ? `Due: ${new Date(task.dueDate).toLocaleDateString()}. ` : ''}${task.storyPoints ? `Story Points: ${task.storyPoints}. ` : ''}Please review and update your status in the Agile board.`;
            const assignmentMsg = new Message({
              conversationId: teamMember.privateConversationId,
              sender: req.user.id,
              content: assignmentMsgText,
              readBy: [req.user.id]
            });
            await assignmentMsg.save();

            await Conversation.findByIdAndUpdate(teamMember.privateConversationId, {
              lastMessage: { content: assignmentMsgText, sender: req.user.id, timestamp: new Date() }
            });

            if (req.io) {
              req.io.to(teamMember.privateConversationId.toString()).emit('new_message', assignmentMsg);
            }
          }
        }
      }

      // Send email notification
      const emailHTML = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
          <h2 style="color: #4f46e5; text-transform: uppercase; letter-spacing: 2px;">📋 New Task Assignment</h2>
          <p style="font-size: 16px; color: #333;">Dear <strong>${task.assignee.firstName}</strong>,</p>
          <p style="font-size: 16px; color: #333;">You have been assigned a new task: <strong>${task.title}</strong> in the project <strong>${task.projectId ? task.projectId.name : 'your project'}</strong>.</p>
          <p style="font-size: 16px; color: #333;"><strong>Task Details:</strong></p>
          <ul style="font-size: 16px; color: #333;">
            <li><strong>Task ID:</strong> ${task.key}</li>
            <li><strong>Priority:</strong> <span style="text-transform: uppercase; font-weight: bold;">${task.priority}</span></li>
            ${task.dueDate ? `<li><strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleDateString()}</li>` : ''}
            ${task.storyPoints ? `<li><strong>Story Points:</strong> ${task.storyPoints}</li>` : ''}
          </ul>
          <p style="font-size: 16px; color: #333;">Check your private chat for onboarding details. Please review and start work when ready!</p>
          <br/>
          <p style="font-size: 14px; color: #666;">Access your Agile Workspace for more details.<br/><strong>The UnFold Enterprise System</strong></p>
        </div>
      `;

      try {
        await sendEmail({
          email: task.assignee.email,
          subject: `📋 New Task Assigned: ${task.key} - ${task.title}`,
          message: `You have been assigned a new task: ${task.title}.`,
          html: emailHTML
        });
      } catch (err) {
        console.error("Failed to send task assignment email", err);
      }

      // Track notification in task
      task.notificationsSent.push({
        userId: task.assignee._id,
        type: 'assignment',
        sentAt: new Date()
      });
      await task.save();
    }
    
    res.json(task);
  } catch (err) {
    next(err);
  }
};

exports.addTaskComment = async (req, res, next) => {
  try {
    const task = await AgileTask.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    task.comments.push({
      userId: req.user.id,
      text: req.body.text
    });
    await task.save();
    
    if (req.io) req.io.emit('agile:task_updated', task);
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const task = await AgileTask.findByIdAndDelete(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    
    // Emit deletion event so clients can remove it from their boards
    if (req.io) {
      req.io.emit('agile:task_deleted', { taskId: req.params.taskId });
    }
    
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// --- SUBMISSION WORKFLOW ---
exports.submitTaskWork = async (req, res, next) => {
  try {
    const { description, attachments } = req.body;
    
    const task = await AgileTask.findById(req.params.taskId)
      .populate('assignee', 'firstName lastName email')
      .populate('reporter', 'firstName lastName email');
    
    if (!task) return res.status(404).json({ message: 'Task not found' });
    
    // Only assignee can submit
    if (String(task.assignee._id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'forbidden', message: 'Only the assignee can submit work' });
    }

    task.submissionData = {
      status: 'submitted',
      submittedAt: new Date(),
      submissionDescription: description || '',
      submissionAttachments: attachments || [],
    };

    task.status = 'review';
    await task.save();

    // Find private conversation for notification
    const agileProj = await AgileProject.findById(task.projectId);
    if (agileProj) {
      const bigProj = await BigProject.findOne({ _id: agileProj.bigProjectId });
      if (bigProj) {
        const mentor = bigProj.teamMembers.find(m => String(m.userId) === String(task.reporter._id));
        if (mentor && mentor.privateConversationId) {
          const submissionMsgText = `Task Submitted: ${task.key} - ${task.title}. ${description ? `Notes: ${description}. ` : ''}Please review the submission and provide feedback.`;
          const submissionMsg = new Message({
            conversationId: mentor.privateConversationId,
            sender: task.assignee._id,
            content: submissionMsgText,
            readBy: [req.user.id]
          });
          await submissionMsg.save();

          await Conversation.findByIdAndUpdate(mentor.privateConversationId, {
            lastMessage: { content: submissionMsgText, sender: task.assignee._id, timestamp: new Date() }
          });

          if (req.io) {
            req.io.to(mentor.privateConversationId.toString()).emit('new_message', submissionMsg);
          }
        }
      }
    }

    // Emit update for real-time board sync
    if (req.io) {
      req.io.emit('agile:task_updated', task);
    }

    res.json({ message: 'Work submitted for review', task });
  } catch (err) {
    next(err);
  }
};

exports.reviewTaskSubmission = async (req, res, next) => {
  try {
    const { feedback, approved } = req.body;
    
    const task = await AgileTask.findById(req.params.taskId)
      .populate('assignee', 'firstName lastName email')
      .populate('reporter', 'firstName lastName email');
    
    if (!task) return res.status(404).json({ message: 'Task not found' });
    
    // Only reporter (mentor) can review
    if (String(task.reporter._id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'forbidden', message: 'Only the task reporter can review submissions' });
    }

    if (approved) {
      task.submissionData.status = 'approved';
      task.submissionData.reviewedAt = new Date();
      task.submissionData.reviewFeedback = feedback || 'Approved!';
      task.status = 'done';

      // Find big project to increment completed tasks
      const agileProj = await AgileProject.findById(task.projectId);
      if (agileProj) {
        const bigProj = await BigProject.findOne({ _id: agileProj.bigProjectId });
        if (bigProj) {
          const teamMember = bigProj.teamMembers.find(m => String(m.userId) === String(task.assignee._id));
          if (teamMember) {
            teamMember.completedTasks = (teamMember.completedTasks || 0) + 1;
            teamMember.performanceScore = Math.min(100, (teamMember.performanceScore || 0) + 10);
            await bigProj.save();
          }
        }
      }

      // Send approval message to student via private conversation
      // (handled below via teamMember2 lookup)

      // Find private conversation with assignee
      const agileProj2 = await AgileProject.findById(task.projectId);
      if (agileProj2) {
        const bigProj2 = await BigProject.findOne({ _id: agileProj2.bigProjectId });
        if (bigProj2) {
          const teamMember2 = bigProj2.teamMembers.find(m => String(m.userId) === String(task.assignee._id));
          if (teamMember2 && teamMember2.privateConversationId) {
            const approvalText = `Task Approved! ${task.key}: ${task.title}. Excellent work! Your submission has been approved. ${feedback ? `Feedback: ${feedback}. ` : ''}Keep up the great work!`;
            const approvalMsgStudent = new Message({
              conversationId: teamMember2.privateConversationId,
              sender: req.user.id,
              content: approvalText,
              readBy: [req.user.id]
            });
            await approvalMsgStudent.save();

            await Conversation.findByIdAndUpdate(teamMember2.privateConversationId, {
              lastMessage: { content: approvalText, sender: req.user.id, timestamp: new Date() }
            });

            if (req.io) {
              req.io.to(teamMember2.privateConversationId.toString()).emit('new_message', approvalMsgStudent);
            }
          }
        }
      }
    } else {
      // Rejected - request changes
      task.submissionData.status = 'rejected';
      task.submissionData.reviewedAt = new Date();
      task.submissionData.reviewFeedback = feedback || 'Please address the feedback and resubmit';
      task.status = 'in_progress';

      // Send rejection message to student
      const agileProj3 = await AgileProject.findById(task.projectId);
      if (agileProj3) {
        const bigProj3 = await BigProject.findOne({ _id: agileProj3.bigProjectId });
        if (bigProj3) {
          const teamMember3 = bigProj3.teamMembers.find(m => String(m.userId) === String(task.assignee._id));
          if (teamMember3 && teamMember3.privateConversationId) {
            const rejectionText = `Changes Requested: ${task.key}: ${task.title}. Feedback: ${feedback || 'Please review and make the necessary changes.'}. Please update your submission and resubmit when ready.`;
            const rejectionMsg = new Message({
              conversationId: teamMember3.privateConversationId,
              sender: req.user.id,
              content: rejectionText,
              readBy: [req.user.id]
            });
            await rejectionMsg.save();

            await Conversation.findByIdAndUpdate(teamMember3.privateConversationId, {
              lastMessage: { content: rejectionText, sender: req.user.id, timestamp: new Date() }
            });

            if (req.io) {
              req.io.to(teamMember3.privateConversationId.toString()).emit('new_message', rejectionMsg);
            }
          }
        }
      }
    }

    await task.save();

    // Emit update for real-time board sync
    if (req.io) {
      req.io.emit('agile:task_updated', task);
    }

    res.json({ message: approved ? 'Submission approved' : 'Feedback sent, changes requested', task });
  } catch (err) {
    next(err);
  }
};
