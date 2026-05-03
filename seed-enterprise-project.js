const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load env
dotenv.config();

// Connect to DB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/grad_project');
    console.log('✅ MongoDB Connected for Seeding');
  } catch (err) {
    console.error('❌ Connection Error:', err);
    process.exit(1);
  }
};

const runSeed = async () => {
  await connectDB();

  try {
    // Models
    const User = require('./src/modules/user/models/User');
    const BigProject = require('./src/modules/big-project/bigProject.model');
    const { AgileProject, AgileEpic, AgileSprint, AgileTask } = require('./src/modules/agile/agile.model');

    // 1. Get the Company user and the Student user
    let companyUser = await User.findOne({ email: 'monbontech@gmail.com' });
    let studentUser = await User.findOne({ email: 'mouniramir39@gmail.com' });
    
    if (!companyUser) companyUser = await User.findOne({ role: 'company' });
    if (!studentUser) studentUser = await User.findOne({ role: 'student' });

    if (!companyUser) {
      console.error('❌ No company user found in database!');
      process.exit(1);
    }
    const companyId = companyUser._id;
    const studentId = studentUser ? studentUser._id : null;

    console.log(`👨‍💻 Using Company: ${companyUser.firstName} ${companyUser.lastName}`);

    // --- CLEANUP EXISTING DEMO DATA ---
    await BigProject.deleteMany({ title: 'UnFold Quantum AI Trading Engine' });
    await AgileProject.deleteMany({ key: 'QTE' });
    console.log('🧹 Cleaned up old seed data');

    // --- 2. CREATE BIG PROJECT ---
    const bigProject = new BigProject({
      companyId: companyId,
      mentorId: companyId,
      title: 'UnFold Quantum AI Trading Engine',
      description: 'A hyper-scalable, low-latency cryptocurrency trading engine powered by Deep Reinforcement Learning. Designed to process 100,000 transactions per second with sub-millisecond execution times. This project requires elite engineering talent to architect the Kubernetes infrastructure, train the neural networks, and build the real-time React Mission Control HUD.',
      techStack: ['Node.js', 'Rust', 'React.js', 'MongoDB', 'Redis', 'Kafka', 'TensorFlow', 'Kubernetes'],
      requiredRoles: [
        {
          role: 'backend',
          count: 2,
          skills: ['Node.js', 'Rust', 'Kafka', 'Redis'],
          description: 'Architect the high-throughput WebSocket streaming engine and order matching microservices.',
          tasks: ['Implement Redis Pub/Sub', 'Build Order Matching Engine', 'Optimize WebSocket latency'],
          responsibilities: 'Own the core backend infrastructure and ensure 99.99% uptime.'
        },
        {
          role: 'frontend',
          count: 1,
          skills: ['React.js', 'TypeScript', 'TailwindCSS', 'Framer Motion'],
          description: 'Build the cinematic, dark-mode Mission Control HUD for live market analytics.',
          tasks: ['Build Candlestick Charts', 'Implement WebSocket Client', 'Design Glassmorphic UI'],
          responsibilities: 'Deliver a breathtaking, zero-lag enterprise dashboard.'
        },
        {
          role: 'data',
          count: 1,
          skills: ['Python', 'TensorFlow', 'Pandas'],
          description: 'Train the Deep Q-Network algorithms using historical Binance order book data.',
          tasks: ['Clean historical market data', 'Train DQN Agent', 'Backtest algorithm strategy'],
          responsibilities: 'Develop highly profitable and risk-averse trading strategies.'
        }
      ],
      maxTeamSize: 4,
      status: 'recruiting',
      difficulty: 'expert',
      projectTarget: 'Process 100k TPS with <1ms latency',
      benefits: ['Master Distributed Systems', 'Deep Learning practical experience', 'Enterprise React Architecture'],
      scoreReward: 7500,
      certificateReward: true
    });
    await bigProject.save();
    console.log('🚀 Big Project Created');

    // --- 3. CREATE AGILE PROJECT ---
    const agileProject = new AgileProject({
      companyId: companyId,
      bigProjectId: bigProject._id,
      key: 'QTE',
      name: 'UnFold Quantum AI Trading Engine',
      description: bigProject.description,
      lead: companyId,
      assignees: studentId ? [companyId, studentId] : [companyId]
    });
    await agileProject.save();
    console.log('📊 Agile Project Created');

    // --- 4. CREATE EPICS ---
    const epic1 = new AgileEpic({ projectId: agileProject._id, name: 'Core Infrastructure & DevOps Pipeline', description: 'Setup K8s, CI/CD, and Redis caching layers', color: '#8B5CF6', status: 'in_progress' });
    const epic2 = new AgileEpic({ projectId: agileProject._id, name: 'AI Trading Algorithm Engine', description: 'DQN Neural Networks and Order matching logic', color: '#EC4899', status: 'in_progress' });
    const epic3 = new AgileEpic({ projectId: agileProject._id, name: 'Mission Control Dashboard', description: 'React Frontend HUD and Analytics', color: '#10B981', status: 'todo' });
    await Promise.all([epic1.save(), epic2.save(), epic3.save()]);
    console.log('🎯 Epics Created');

    // --- 5. CREATE SPRINTS ---
    const now = new Date();
    
    // Sprint 1 (Completed 2 weeks ago)
    const sprint1Start = new Date(now.getTime() - (28 * 24 * 60 * 60 * 1000));
    const sprint1End = new Date(now.getTime() - (14 * 24 * 60 * 60 * 1000));
    const sprint1 = new AgileSprint({ projectId: agileProject._id, name: 'Sprint 1: Infrastructure Bootstrap', goal: 'Establish CI/CD and DB Architecture', startDate: sprint1Start, endDate: sprint1End, status: 'completed' });

    // Sprint 2 (Active Now)
    const sprint2Start = new Date(now.getTime() - (3 * 24 * 60 * 60 * 1000));
    const sprint2End = new Date(now.getTime() + (11 * 24 * 60 * 60 * 1000));
    const sprint2 = new AgileSprint({ projectId: agileProject._id, name: 'Sprint 2: Algorithm Alpha & Streaming', goal: 'Launch V1 of the AI and connect WebSockets', startDate: sprint2Start, endDate: sprint2End, status: 'active' });

    // Sprint 3 (Planned for future)
    const sprint3 = new AgileSprint({ projectId: agileProject._id, name: 'Sprint 3: Security & Polish', goal: 'Penetration testing and UI animations', status: 'planned' });

    await Promise.all([sprint1.save(), sprint2.save(), sprint3.save()]);
    console.log('⏱️ Sprints Created');

    // --- 6. CREATE TASKS ---
    let taskCounter = 1;
    const createTask = async (title, type, status, priority, epicId, sprintId, storyPoints) => {
      const task = new AgileTask({
        projectId: agileProject._id,
        sprintId: sprintId,
        epicId: epicId,
        key: `QTE-${taskCounter++}`,
        title,
        description: `Detailed requirements for: ${title}. Ensure highly performant and scalable code.`,
        type,
        priority,
        status,
        storyPoints,
        assignee: studentId || companyId,
        reporter: companyId,
        tags: [type === 'bug' ? 'Hotfix' : 'Feature', 'Enterprise']
      });
      return task.save();
    };

    // SPRINT 1 TASKS (All Done)
    await createTask('Implement Redis Pub/Sub for Market Data', 'story', 'done', 'high', epic1._id, sprint1._id, 8);
    await createTask('Set up Kubernetes Cluster on AWS EKS', 'story', 'done', 'critical', epic1._id, sprint1._id, 13);
    await createTask('Configure GitHub Actions for automated Docker builds', 'task', 'done', 'medium', epic1._id, sprint1._id, 5);

    // SPRINT 2 TASKS (Active)
    await createTask('Train initial DQN model using historical Binance data', 'story', 'in_progress', 'high', epic2._id, sprint2._id, 13);
    await createTask('Memory leak in Node.js WebSocket adapter under high load', 'bug', 'todo', 'critical', epic1._id, sprint2._id, 8);
    await createTask('Build Real-time Candlestick Chart Component in React', 'story', 'in_progress', 'high', epic3._id, sprint2._id, 8);
    await createTask('Design Dark Mode Color Palette for Mission Control HUD', 'task', 'review', 'low', epic3._id, sprint2._id, 3);
    await createTask('Optimize Rust Order Matching microservice CPU usage', 'story', 'todo', 'high', epic2._id, sprint2._id, 5);

    // SPRINT 3 TASKS (Backlog / Planned)
    await createTask('Implement Rate Limiting Middleware using Redis', 'story', 'backlog', 'medium', epic1._id, sprint3._id, 5);
    await createTask('Add OAuth2 SSO Integration for Enterprise Clients', 'story', 'backlog', 'high', epic3._id, sprint3._id, 8);
    await createTask('Penetration test trading API endpoints', 'task', 'backlog', 'critical', epic1._id, sprint3._id, 8);
    
    // BACKLOG TASKS (No Sprint)
    await createTask('Migrate legacy user data to new MongoDB schema', 'task', 'backlog', 'low', epic1._id, null, 3);
    await createTask('Draft marketing copy for V1 Launch', 'task', 'backlog', 'low', null, null, 2);

    console.log('✅ 13 Enterprise Tasks Created');
    console.log('\\n🎉 SEEDING COMPLETE! You can now check the Agile Board. 🎉');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

runSeed();
