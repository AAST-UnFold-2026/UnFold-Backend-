const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

// Models
const User = require('./src/modules/user/models/User');
const Experience = require('./src/modules/user/models/Experience');
const Education = require('./src/modules/user/models/Education');
const Military = require('./src/modules/user/models/Military');
const Volunteering = require('./src/modules/user/models/Volunteering');
const Certification = require('./src/modules/user/models/Certification');
const Course = require('./src/modules/user/models/Course');
const Language = require('./src/modules/user/models/Language');
const Task = require('./src/modules/task/task.model');
const Application = require('./src/modules/task/application.model');
const { Conversation, Message } = require('./src/modules/messaging/message.model');
const Event = require('./src/modules/content/event.model');
const Post = require('./src/modules/content/post.model');
const BigProject = require('./src/modules/big-project/bigProject.model');
const Project = require('./src/modules/project/project.model');
const { AgileProject, AgileSprint, AgileEpic, AgileTask } = require('./src/modules/agile/agile.model');
const Badge = require('./src/modules/user/models/Badge');

const studentNames = [
  'Ahmed Sameh', 'Farag Mohamed', 'Amr Farag', // Top 3
  'Mostafa Adel', 'Mounir Amir', 'Mohamed Hesham', 'Aly Atef', 'Mazen Senary',
  'Mazy Elmasry', 'Omar Hesham', 'Malaak Mekhaeil', 'Donia Ashraf', 'Zeina Haitham',
  'Rana Said', 'Farah Basha', 'Mayar Essam', 'Shahd Elgohbary', 'Randa Hesham',
  'Mirna Dowidar', 'Marwan Dowidar', 'Seif Ahmed', 'Mohamed Saeed', 'George Kamil'
];

const companiesData = [
  {
    firstName: 'TechCorp', lastName: 'Inc', email: 'contact@techcorp.dev',
    industry: 'Software Engineering', overview: 'A leading global provider of software engineering solutions.',
    website: 'https://techcorp.dev', companySize: '1000-5000', headquarters: 'Cairo, Egypt',
    specialties: 'Cloud, AI, Enterprise Software', avatarUrl: 'https://i.pravatar.cc/150?u=techcorp'
  },
  {
    firstName: 'NovaTech', lastName: 'Solutions', email: 'hello@novatech.dev',
    industry: 'Financial Technology', overview: 'Innovating the payment infrastructure for millions of businesses.',
    website: 'https://novatech.dev', companySize: '500-1000', headquarters: 'Dubai, UAE',
    specialties: 'Fintech, Payments, Blockchain', avatarUrl: 'https://i.pravatar.cc/150?u=novatech'
  },
  {
    firstName: 'PixelStudio', lastName: 'Design', email: 'design@pixelstudio.dev',
    industry: 'Design & UX', overview: 'Creative agency focused on digital product design.',
    website: 'https://pixelstudio.dev', companySize: '50-200', headquarters: 'Alexandria, Egypt',
    specialties: 'UI/UX, Branding, Web Design', avatarUrl: 'https://i.pravatar.cc/150?u=pixelstudio'
  }
];

const tasksData = [
  {
    title: 'Frontend React Developer', careerField: 'Frontend Development', storyPoints: 5, tags: ['React', 'TypeScript', 'Tailwind'],
    descriptions: [
      'Implement pixel-perfect UI components for our new customer dashboard. You will work closely with our design team to ensure high accessibility and performance standards.',
      'Refactor our legacy state management to use React Context and Hooks. Focus on reducing bundle size and improving component reusability across the application.',
      'Develop a complex data visualization module using D3.js or Recharts. The goal is to provide our users with deep insights into their financial performance.'
    ]
  },
  {
    title: 'Backend Systems Engineer', careerField: 'Backend Development', storyPoints: 8, tags: ['Go', 'Kubernetes', 'PostgreSQL'],
    descriptions: [
      'Design and implement a high-throughput messaging microservice using RabbitMQ and Go. The system must handle over 10k messages per second with low latency.',
      'Optimize our database schema and query performance for the core transaction module. Identify bottlenecks and implement caching strategies using Redis.',
      'Build a robust OAuth2 authentication service that supports multi-tenant configurations and high-security standards for enterprise clients.'
    ]
  },
  {
    title: 'Machine Learning Researcher', careerField: 'AI & Machine Learning', storyPoints: 8, tags: ['Python', 'PyTorch', 'FastAPI'],
    descriptions: [
      'Fine-tune large language models for domain-specific sentiment analysis. Evaluate performance against baseline metrics and optimize for production deployment.',
      'Develop a computer vision pipeline for real-time object detection in surveillance feeds. Focus on reducing false positives in low-light environments.',
      'Implement a recommendation engine using collaborative filtering and neural networks. Integrate the model with our existing product recommendation API.'
    ]
  },
  {
    title: 'Product Designer (UI/UX)', careerField: 'UI/UX Design', storyPoints: 5, tags: ['Figma', 'Prototyping', 'User Research'],
    descriptions: [
      'Conduct a series of usability tests for our new mobile onboarding flow. Synthesize findings into actionable design improvements and high-fidelity prototypes.',
      'Create a comprehensive design system for our suite of enterprise tools. Ensure consistency across mobile and desktop platforms while maintaining brand identity.',
      'Design a new interactive reporting dashboard that simplifies complex data sets for non-technical users. Iterate based on stakeholder feedback.'
    ]
  },
  {
    title: 'DevOps & Infrastructure', careerField: 'Cloud Engineering', storyPoints: 8, tags: ['Terraform', 'AWS', 'Docker'],
    descriptions: [
      'Automate our CI/CD pipeline using GitHub Actions and AWS ECR. Goal is to achieve zero-downtime deployments for our core production cluster.',
      'Implement a comprehensive monitoring and alerting system using Prometheus and Grafana. Set up automated incident response triggers for critical services.',
      'Migrate our monolithic infrastructure to a containerized environment on Amazon EKS. Focus on network security and cross-region high availability.'
    ]
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/unfold');
    console.log('✅ Connected to MongoDB (unfold database)');

    // 1. Wipe database
    const collections = [User, Experience, Education, Military, Volunteering, Certification, Course, Language, Task, Application, Conversation, Message, Event, Post, BigProject, Project, AgileProject, AgileSprint, AgileEpic, AgileTask, Badge];
    for (const model of collections) await model.deleteMany({});
    console.log('🧹 Cleaned existing records.');

    const password = 'Unfold#2026';

    // 2. Seed Companies
    const companyDocs = [];
    for (const c of companiesData) {
      const comp = await User.create({
        firstName: c.firstName,
        lastName: c.lastName,
        email: c.email,
        password,
        role: 'company',
        title: 'Partner Company',
        location: c.headquarters,
        industry: c.industry,
        overview: c.overview,
        website: c.website,
        companySize: c.companySize,
        headquarters: c.headquarters,
        specialties: c.specialties,
        avatarUrl: null
      });
      companyDocs.push(comp);
    }
    console.log(`🏢 Seeded ${companyDocs.length} companies.`);

    // 2.5 Seed Company Members (Realistic Egyptian Staff)


    // 3. Seed Tasks (100 tasks)
    const taskDocs = [];
    for (let i = 0; i < 100; i++) {
      const comp = companyDocs[i % companyDocs.length];
      const template = tasksData[i % tasksData.length];
      const descIndex = i % template.descriptions.length;
      const variation = Math.floor(i / tasksData.length) + 1;

      // Randomize deadline between 7 and 30 days from now
      const deadlineDays = Math.floor(Math.random() * 23) + 7;
      const deadline = new Date(Date.now() + deadlineDays * 24 * 60 * 60 * 1000);

      const task = await Task.create({
        companyId: comp._id,
        creatorId: comp._id,
        title: `${template.title} - Batch ${variation}`,
        companyName: `${comp.firstName} ${comp.lastName}`.trim(),
        location: comp.location,
        careerField: template.careerField,
        storyPoints: template.storyPoints,
        description: template.descriptions[descIndex] + " " + "This task requires high attention to detail and a commitment to engineering excellence. You will be expected to deliver clean, documented, and tested code that aligns with our core principles of scalability and performance.",
        tags: template.tags,
        deadline,
        status: 'open',
        rubric: [
          { criterion: 'Architecture', weight: 40, description: 'Code structure and patterns' },
          { criterion: 'Implementation', weight: 40, description: 'Correctness and efficiency' },
          { criterion: 'Documentation', weight: 20, description: 'Comments and README quality' }
        ]
      });
      taskDocs.push(task);
    }
    console.log(`📋 Seeded ${taskDocs.length} unique tasks.`);

    // 4. Seed Big Projects
    const bigProjectDocs = [];
    const bpTemplates = [
      { title: 'Global Supply Chain Optimizer', techStack: ['React', 'Node.js', 'PostgreSQL', 'Docker'], difficulty: 'expert' },
      { title: 'AI-Driven Health Diagnostics', techStack: ['Python', 'TensorFlow', 'FastAPI', 'AWS'], difficulty: 'advanced' },
      { title: 'Decentralized Finance Protocol', techStack: ['Solidity', 'Ethers.js', 'Next.js'], difficulty: 'expert' }
    ];

    for (let i = 0; i < bpTemplates.length; i++) {
      const comp = companyDocs[i % companyDocs.length];
      const template = bpTemplates[i];
      const bp = await BigProject.create({
        companyId: comp._id,
        mentorId: comp._id,
        title: template.title,
        description: `Join us in building the next generation of ${template.title}. This is a long-term enterprise project that will impact millions of users worldwide. We are looking for dedicated students who want to gain real-world experience in a professional engineering environment.`,
        techStack: template.techStack,
        difficulty: template.difficulty,
        status: 'recruiting',
        applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        startDate: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
        requiredRoles: [
          { role: 'frontend', count: 2, skills: ['React', 'CSS'], description: 'Build the UI' },
          { role: 'backend', count: 2, skills: ['Node', 'SQL'], description: 'Build the API' }
        ],
        tags: ['Enterprise', template.difficulty]
      });
      bigProjectDocs.push(bp);
    }
    console.log(`🚀 Seeded ${bigProjectDocs.length} Big Projects.`);

    // 5. Seed Agile Boards for Big Projects (Professional History for Velocity & Burndown)
    for (const bp of bigProjectDocs) {
      const ap = await AgileProject.create({
        companyId: bp.companyId, bigProjectId: bp._id,
        key: bp.title.split(' ').map(w => w[0]).join('').toUpperCase(),
        name: bp.title, description: bp.description,
        lead: bp.companyId, assignees: []
      });
      
      const now = new Date();
      
      // Sprint 1 (Completed 4 weeks ago)
      const s1Start = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
      const s1End = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      const sprint1 = await AgileSprint.create({ projectId: ap._id, name: 'Sprint 1: Architecture', goal: 'Establish the core database schema and CI/CD pipelines', status: 'completed', startDate: s1Start, endDate: s1End });
      
      // Sprint 2 (Completed 2 weeks ago)
      const s2Start = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      const s2End = new Date(now.getTime() - 0 * 24 * 60 * 60 * 1000);
      const sprint2 = await AgileSprint.create({ projectId: ap._id, name: 'Sprint 2: Core API', goal: 'Develop the primary business logic and user service', status: 'completed', startDate: s2Start, endDate: s2End });
      
      // Sprint 3 (Active, started 3 days ago)
      const s3Start = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
      const s3End = new Date(now.getTime() + 11 * 24 * 60 * 60 * 1000);
      const sprint3 = await AgileSprint.create({ projectId: ap._id, name: 'Sprint 3: UI Implementation', goal: 'Build out the primary dashboard components', status: 'active', startDate: s3Start, endDate: s3End });
      
      const epic = await AgileEpic.create({ projectId: ap._id, name: 'MVP Release', description: 'All essential features required for the v1 launch of the platform.', status: 'in_progress', color: '#10b981' });
      
      const reporterId = bp.companyId;

      // Helper to generate realistic tasks with GitHub PRs and burndown timestamps
      const createTasks = async (sprint, titles, isCompleted) => {
        for (let i = 0; i < titles.length; i++) {
          const isDone = sprint ? (isCompleted || i < 2) : false; 
          const isReview = sprint ? (!isCompleted && i === 2) : false;
          
          const startDate = sprint ? sprint.startDate : new Date();
          const completionDay = Math.floor(Math.random() * (isCompleted ? 14 : 3)) + 1;
          const completedAt = new Date(startDate.getTime() + completionDay * 24 * 60 * 60 * 1000);

          const taskType = i % 3 === 0 ? 'story' : i % 3 === 1 ? 'task' : 'bug';
          const dueDate = new Date(startDate.getTime() + (Math.random() * 10 + 5) * 24 * 60 * 60 * 1000);

          await AgileTask.create({
            projectId: ap._id, 
            sprintId: sprint ? sprint._id : undefined, 
            epicId: epic._id,
            key: `${ap.key}-${Math.floor(Math.random() * 10000)}`, 
            title: titles[i],
            description: `As a user, I want to ${titles[i].toLowerCase()} so that I can achieve my goals. Acceptance criteria: Code must be tested, reviewed, and deployed.`,
            type: taskType,
            status: sprint ? (isDone ? 'done' : isReview ? 'review' : 'todo') : 'backlog',
            priority: ['medium', 'high', 'critical'][i % 3],
            storyPoints: [3, 5, 8, 2][i % 4],
            reporter: reporterId,
            tags: ['backend', 'frontend', 'urgent'].slice(0, Math.floor(Math.random() * 3) + 1),
            dueDate: dueDate,
            createdAt: startDate,
            updatedAt: isDone ? completedAt : startDate, 
            comments: [{ userId: reporterId, text: 'Make sure to check the Figma files before starting on this.', createdAt: startDate }], 
            submissionData: (isDone || isReview) ? {
              status: isDone ? 'approved' : 'submitted',
              submissionUrl: `https://github.com/${ap.key.toLowerCase()}/core/pull/${Math.floor(Math.random() * 100) + 1}`,
              submissionDescription: `feat: completed ${titles[i].toLowerCase()}\n\nCloses #${Math.floor(Math.random() * 50)}\nAutomated tests passed.`,
              reviewFeedback: isDone ? 'LGTM! Code is clean and matches requirements.' : '',
              submittedAt: completedAt
            } : undefined
          });
        }
      };

      await createTasks(sprint1, ['Setup Repository', 'Define DB Schema', 'Configure CI/CD', 'Authentication API'], true);
      await createTasks(sprint2, ['User Service', 'Payment Gateway Integration', 'Email Notifications', 'Role Management'], true);
      await createTasks(sprint3, ['Dashboard Layout', 'Profile Component', 'Analytics View', 'Settings Page', 'Dark Mode'], false);
      await createTasks(null, ['Setup Redis Cache', 'Write E2E tests', 'Refactor UI Components', 'Add Multi-language Support', 'Optimize DB Queries', 'Security Audit', 'Performance Tuning'], false);
    }
    console.log('🏗️ Seeded professional Agile boards with historical Sprints, GitHub PRs, and dynamic Burndown data.');

    // 6. Seed Students
    const studentDocs = [];
    for (const fullName of studentNames) {
      const [firstName, lastName] = fullName.split(' ');
      const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@unfold.dev`;
      const st = await User.create({
        firstName, lastName, email, password, role: 'student',
        title: 'Software Engineer', bio: 'Aspiring developer focused on clean code.',
        location: 'Cairo, Egypt', avatarUrl: null,
        skills: ['JavaScript', 'React', 'Node.js'], projects: [], completedTasks: 0
      });

      // Sub-models
      await Education.create({ userId: st._id, school: 'AAST', degree: 'BSc', fieldOfStudy: 'Computer Science', startYear: '2022', endYear: '2026' });
      await Experience.create({ userId: st._id, company: 'Freelance', role: 'Developer', startYear: '2023', description: 'Worked on various web projects.' });
      await Military.create({ userId: st._id, status: 'Postponed' });
      await Certification.create({ userId: st._id, name: 'AWS Cloud Practitioner', organization: 'Amazon', issueYear: '2024' });
      await Course.create({ userId: st._id, title: 'Advanced React Patterns', provider: 'Frontend Masters', completionDate: '2023-12-01' });
      await Volunteering.create({ userId: st._id, organization: 'Resala Charity', role: 'Technical Assistant', period: '2023 - Present', description: 'Assisting in IT workshops for kids.' });
      await Language.create({ userId: st._id, language: 'Arabic', proficiency: 'native' });
      await Language.create({ userId: st._id, language: 'English', proficiency: 'fluent' });

      studentDocs.push(st);
    }
    console.log(`🎓 Seeded ${studentDocs.length} students with full profiles.`);

    // 6. Workflow Simulation & Rankings (Mixed Statuses & Experience Levels)
    for (let i = 0; i < studentDocs.length; i++) {
      const st = studentDocs[i];
      const name = fullName(st);

      let targetApproved = 0;
      let isBeginner = false;

      // Experience Level Logic
      if (name === 'Ahmed Sameh') targetApproved = 50;
      else if (name === 'Farag Mohamed') targetApproved = 48;
      else if (name === 'Amr Farag') targetApproved = 45;
      else {
        // Randomly make 20% of students beginners
        if (Math.random() < 0.2) {
          isBeginner = true;
          targetApproved = 0;
        } else {
          targetApproved = Math.floor(Math.random() * 25) + 1;
        }
      }

      const projects = [];

      if (!isBeginner) {
        // 1. Task-linked Projects
        for (let j = 0; j < Math.min(targetApproved, 3); j++) {
          const task = taskDocs[j % taskDocs.length];
          const projData = {
            name: task.title,
            description: `A production-level implementation of ${task.title} for ${task.companyName}. Focused on performance and clean architecture.`,
            repoUrl: 'https://github.com/example/task-repo',
            topTechnology: task.tags[0]
          };
          projects.push(projData);

          // Create standalone project document
          await Project.create({
            title: projData.name,
            description: projData.description,
            repoUrl: projData.repoUrl,
            topTechnology: projData.topTechnology,
            owner: st._id,
            status: 'completed',
            source: 'profile',
            progress: 100
          });
        }

        // 2. Personal Projects (Add 1-2 unique personal projects)
        const personalProjs = [
          { name: 'Personal Portfolio', description: 'A sleek, responsive portfolio built with Next.js and Framer Motion.', tech: 'Next.js' },
          { name: 'Recipe Finder App', description: 'A mobile-first web app that suggests recipes based on ingredients you have.', tech: 'React Native' },
          { name: 'Budget Tracker', description: 'A simple financial management tool with data visualization and spending alerts.', tech: 'JavaScript' },
          { name: 'Weather Dashboard', description: 'Real-time weather updates using OpenWeatherMap API and Chart.js.', tech: 'TypeScript' }
        ];
        const pCount = Math.floor(Math.random() * 2) + 1;
        for (let p = 0; p < pCount; p++) {
          const pp = personalProjs[Math.floor(Math.random() * personalProjs.length)];
          projects.push({ name: pp.name, description: pp.description, repoUrl: 'https://github.com/example/personal', topTechnology: pp.tech });

          // Create standalone project document
          await Project.create({
            title: pp.name,
            description: pp.description,
            repoUrl: 'https://github.com/example/personal',
            topTechnology: pp.tech,
            owner: st._id,
            status: 'in-progress',
            source: 'workspace',
            progress: Math.floor(Math.random() * 90) + 10
          });
        }

        // Approved Applications
        for (let j = 0; j < targetApproved; j++) {
          const task = taskDocs[j % taskDocs.length];
          await Application.create({
            taskId: task._id, studentId: st._id, firstName: st.firstName, lastName: st.lastName,
            email: st.email, status: 'Accepted', submissionStatus: 'Approved', submittedAt: new Date()
          });
        }

        // Mix in some realistic noise (only for non-beginners)
        const noiseCount = Math.floor(Math.random() * 5);
        for (let k = 0; k < noiseCount; k++) {
          const task = taskDocs[(targetApproved + k) % taskDocs.length];
          const random = Math.random();
          let status = 'Pending';
          let subStatus = 'Not Started';

          if (random < 0.3) {
            status = 'Rejected';
            subStatus = 'Rejected';
          } else if (random < 0.6) {
            status = 'Accepted';
            subStatus = 'Submitted';
          } else {
            status = 'Pending';
            subStatus = 'Not Started';
          }

          await Application.create({
            taskId: task._id, studentId: st._id, firstName: st.firstName, lastName: st.lastName,
            email: st.email, status, submissionStatus: subStatus, submittedAt: subStatus === 'Submitted' ? new Date() : null
          });
        }
      }

      // Big Project Applications (Even beginners might apply!)
      for (const bp of bigProjectDocs) {
        if (Math.random() < (isBeginner ? 0.2 : 0.5)) {
          const bpStatus = Math.random() > 0.6 ? 'accepted' : 'pending';
          await BigProject.findByIdAndUpdate(bp._id, {
            $push: {
              applications: {
                studentId: st._id,
                desiredRole: ['frontend', 'backend'][Math.floor(Math.random() * 2)],
                coverLetter: isBeginner ? 'I am a motivated beginner looking to learn.' : 'I have strong experience in this field and want to contribute.',
                status: bpStatus
              }
            }
          });
          if (bpStatus === 'accepted') {
            await BigProject.findByIdAndUpdate(bp._id, {
              $push: { teamMembers: { userId: st._id, role: 'Developer' } }
            });
          }
        }
      }

      await User.findByIdAndUpdate(st._id, { completedTasks: targetApproved, projects });

      // Seed Badges for top students
      if (targetApproved >= 10) {
        await Badge.create({ userId: st._id, name: 'Quick Learner', description: 'Completed 10 professional tasks.', icon: 'zap', category: 'milestone' });
      }
      if (targetApproved > 30) {
        await Badge.create({ userId: st._id, name: 'Elite Shipper', description: 'Completed over 30 professional tasks.', icon: 'award', category: 'milestone' });
        await Badge.create({ userId: st._id, name: 'React Pro', description: 'Excellence in Frontend implementation.', icon: 'code', category: 'skill' });
      }
      if (!isBeginner && Math.random() > 0.5) {
        await Badge.create({ userId: st._id, name: 'Team Player', description: 'Active contributor to team projects.', icon: 'star', category: 'soft_skill' });
      }

      // Seed Agile Tasks for Big Project members
      const myBigProjects = await BigProject.find({ 'teamMembers.userId': st._id });
      for (const bp of myBigProjects) {
        const ap = await AgileProject.findOne({ bigProjectId: bp._id });
        if (ap) {
          // Add student to assignees of the project
          await AgileProject.findByIdAndUpdate(ap._id, { $addToSet: { assignees: st._id } });

          // Assign a task to the student
          await AgileTask.create({
            projectId: ap._id,
            key: `${ap.key}-${Math.floor(Math.random() * 1000)}`,
            title: `Implement feature for ${ap.name}`,
            description: 'Work on the assigned module and ensure it passes all tests.',
            status: 'review',
            assignee: st._id,
            reporter: bp.companyId,
            priority: 'high',
            storyPoints: 5,
            tags: ['feature', 'student-work'],
            dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
            comments: [{ userId: bp.companyId, text: 'Welcome to the team! Looking forward to your PR on this.', createdAt: new Date() }],
            submissionData: {
              status: 'submitted',
              submissionUrl: `https://github.com/${ap.key.toLowerCase()}/core/pull/${Math.floor(Math.random() * 100) + 1}`,
              submissionDescription: `fix: resolved issues in ${ap.name}\n\n- Updated logic to handle edge cases\n- Passes all CI/CD checks\nReady for mentor review.`,
              submittedAt: new Date()
            }
          });
        }
      }
    }
    console.log('🚀 Simulated workflow with Beginner/Pro tiers and Agile assignments.');

    // 8. Messaging (Using correct model fields: content, sender)
    for (let i = 0; i < 3; i++) {
      const st = studentDocs[i];
      const comp = companyDocs[i % companyDocs.length];
      const conv = await Conversation.create({ type: 'direct', participants: [st._id, comp._id] });
      await Message.create({ conversationId: conv._id, sender: comp._id, content: `Hello ${st.firstName}, we reviewed your work on the dashboard. Excellent job!` });
      await Message.create({ conversationId: conv._id, sender: st._id, content: 'Thank you! I really enjoyed working on it. Looking forward to the next steps.' });
    }

    // Student-to-Student Chats
    for (let i = 0; i < 5; i++) {
      const s1 = studentDocs[i];
      const s2 = studentDocs[(i + 1) % 5];
      const conv = await Conversation.create({ type: 'direct', participants: [s1._id, s2._id] });
      await Message.create({ conversationId: conv._id, sender: s1._id, content: `Hey ${s2.firstName}, have you seen the new tasks from TechCorp?` });
      await Message.create({ conversationId: conv._id, sender: s2._id, content: 'Yeah, they look challenging but interesting. Thinking of applying for the Frontend role!' });
    }
    console.log('💬 Seeded mock conversations (Company-Student and Student-Student).');

    // 9. Events
    const eventTypes = ['job_fair', 'deadline', 'interview', 'workshop', 'application'];
    for (let i = 0; i < 5; i++) {
      const comp = companyDocs[i % companyDocs.length];
      await Event.create({
        companyId: comp._id,
        title: ['AAST Career Fair 2026', 'React Workshop', 'Tech Talent Summit', 'Portfolio Review Day', 'Innovation Hackathon'][i],
        date: new Date(Date.now() + (i + 1) * 3 * 24 * 60 * 60 * 1000).toISOString(),
        location: i % 2 === 0 ? 'AAST Smart Village' : 'Zoom Video Call',
        isLive: i === 0
      });
    }
    console.log('📅 Seeded events.');

    // 10. Social Posts with Likes/Comments
    for (let i = 0; i < 5; i++) {
      const comp = companyDocs[i % companyDocs.length];
      const st = studentDocs[i % studentDocs.length];
      const post = await Post.create({
        companyId: comp._id,
        authorId: comp._id,
        text: `We are thrilled to announce that we are opening 10 new student internship slots for the next phase of our platform! Apply now!`,
        mediaLabel: 'Hiring'
      });
      // Add likes and comments
      await Post.findByIdAndUpdate(post._id, {
        $push: {
          likes: studentDocs.slice(0, 5).map(s => s._id),
          comments: { userId: st._id, text: 'This is an amazing opportunity, just applied!' }
        }
      });
    }
    console.log('📝 Seeded social posts with interactions.');

    console.log('🎉 Ultra-Realistic Seeding Complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

function fullName(u) { return `${u.firstName} ${u.lastName}`; }
seed();
