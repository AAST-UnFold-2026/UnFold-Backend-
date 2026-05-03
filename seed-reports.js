const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Report = require('./src/modules/report/report.model');
const User = require('./src/modules/user/models/User');
const Task = require('./src/modules/task/task.model');

// Load env vars
dotenv.config();

const MOCK_REPORTS = [
  {
    reporter: { name: "Sara Hassan", email: "sara@student.com", role: "student" },
    reported: { name: "TechNova Ltd", email: "hr@technova.io", role: "company" },
    type: "S→C",
    category: "Unfair Rejection",
    priority: "High",
    status: "Open",
    description: 'My submission for the "URL Shortener" task was rejected without any feedback. I completed all requirements before the deadline. The mentor never responded to my messages. This seems unfair.',
    taskTitle: "URL Shortener",
    conversation: [
      { sender: "Sara Hassan", message: "Hi James, I just submitted my task! Please review when you have time!", isMentor: false },
      { sender: "James R. (Mentor)", message: "Got it, will check soon.", isMentor: true },
      { sender: "Sara Hassan", message: "It's been 3 days and the task was rejected. No feedback given. 😞", isMentor: false }
    ],
    evidence: [
      { name: "screenshot_1.png", type: "image" },
      { name: "submission.pdf", type: "pdf" },
      { name: "github link", type: "link" }
    ]
  },
  {
    reporter: { name: "Mohamed Karim", email: "mk@student.com", role: "student" },
    reported: { name: "DataSoft", email: "info@datasoft.io", role: "company" },
    type: "S→C",
    category: "Inactive Mentor",
    priority: "High",
    status: "In Review",
    description: "The assigned mentor has not responded to any messages for over 2 weeks. My task deadline is approaching and I need guidance.",
    conversation: [],
    evidence: [{ name: "chat_logs.pdf", type: "pdf" }]
  },
  {
    reporter: { name: "NexCorp HR", email: "hr@nexcorp.com", role: "company" },
    reported: { name: "Lara Ahmed", email: "lara@student.com", role: "student" },
    type: "C→S",
    category: "Plagiarism",
    priority: "Medium",
    status: "In Review",
    description: "The student's submission appears to be copied from an open-source project without attribution.",
    conversation: [],
    evidence: [
      { name: "comparison.pdf", type: "pdf" },
      { name: "github link", type: "link" }
    ]
  },
  {
    reporter: { name: "Youssef Salem", email: "ys@student.com", role: "student" },
    reported: { name: "CloudInc", email: "ops@cloudinc.io", role: "company" },
    type: "S→C",
    category: "Task Too Difficult",
    priority: "Medium",
    status: "Open",
    description: "The task requirements are far beyond junior level. It requires 3+ years of experience in distributed systems.",
    conversation: [],
    evidence: []
  },
  {
    reporter: { name: "Fatima Zahra", email: "fz@student.com", role: "student" },
    reported: { name: "DataSoft", email: "info@datasoft.io", role: "company" },
    type: "S→C",
    category: "Abuse",
    priority: "High",
    status: "Open",
    description: "Received inappropriate and unprofessional messages from the company representative during the review call.",
    conversation: [],
    evidence: [
      { name: "recording.mp4", type: "link" },
      { name: "screenshot.png", type: "image" }
    ]
  },
  {
    reporter: { name: "Ahmed Omar", email: "ao@student.com", role: "student" },
    reported: { name: "TechNova Ltd", email: "hr@technova.io", role: "company" },
    type: "S→C",
    category: "Unfair Rejection",
    priority: "Low",
    status: "Resolved",
    description: "Task was rejected despite meeting all criteria listed in the brief.",
    conversation: [],
    evidence: []
  },
  {
    reporter: { name: "RoboVision HR", email: "hr@robovision.ai", role: "company" },
    reported: { name: "Nour Yasser", email: "ny@student.com", role: "student" },
    type: "C→S",
    category: "Plagiarism",
    priority: "Medium",
    status: "Rejected",
    description: "Suspected plagiarism but upon review the code was original with similar patterns.",
    conversation: [],
    evidence: []
  },
  {
    reporter: { name: "Hana Mostafa", email: "hm@student.com", role: "student" },
    reported: { name: "CloudInc", email: "ops@cloudinc.io", role: "company" },
    type: "S→C",
    category: "Inactive Mentor",
    priority: "Low",
    status: "Resolved",
    description: "Mentor was unresponsive for one week. Issue resolved after escalation.",
    conversation: [],
    evidence: []
  }
];

async function getOrCreateUser(userData) {
  let user = await User.findOne({ email: userData.email });
  if (!user) {
    const parts = userData.name.split(' ');
    user = await User.create({
      firstName: parts[0],
      lastName: parts.slice(1).join(' ') || '',
      email: userData.email,
      password: 'password123', // required field
      role: userData.role
    });
  }
  return user;
}

async function getOrCreateTask(company, creator, title) {
  let task = await Task.findOne({ title });
  if (!task) {
    task = await Task.create({
      companyId: company._id,
      creatorId: creator._id,
      title: title,
      description: 'This is a mock task description for the report seeder. Needs to be at least 100 characters long to pass validation in the model. '.repeat(2),
      careerField: 'Frontend Development',
      storyPoints: 3,
      deadline: new Date(Date.now() + 86400000 * 7),
      rubric: [
        { criterion: 'Functionality', weight: 100, description: 'Works as expected' }
      ]
    });
  }
  return task;
}

async function seedReports() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/unfold');
    console.log('Connected to DB...');

    // Clear existing reports to avoid duplicates
    await Report.deleteMany({});
    console.log('Cleared existing reports...');

    for (const mock of MOCK_REPORTS) {
      const reporter = await getOrCreateUser(mock.reporter);
      const reported = await getOrCreateUser(mock.reported);

      let relatedTask = null;
      if (mock.taskTitle) {
        const companyUser = mock.reported.role === 'company' ? reported : reporter;
        const studentUser = mock.reported.role === 'student' ? reported : reporter;
        relatedTask = await getOrCreateTask(companyUser, companyUser, mock.taskTitle);
      }

      await Report.create({
        reporterId: reporter._id,
        reportedId: reported._id,
        type: mock.type,
        category: mock.category,
        priority: mock.priority,
        status: mock.status,
        description: mock.description,
        relatedTaskId: relatedTask ? relatedTask._id : null,
        conversation: mock.conversation,
        evidence: mock.evidence,
        // Make the mock dates appear in the recent past (e.g., this week) to match the screenshots
        createdAt: new Date(Date.now() - Math.random() * 86400000 * 7)
      });
    }

    console.log('Successfully seeded mock reports!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
}

seedReports();
