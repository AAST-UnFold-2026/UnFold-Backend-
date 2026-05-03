require('dotenv').config();
const mongoose = require('mongoose');
const BigProject = require('./modules/big-project/bigProject.model');
const User = require('./modules/user/models/User');

const seedBigProject = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected.');

    // Find a company user
    const companyUser = await User.findOne({ role: 'company' });
    if (!companyUser) {
      console.log('No company user found. Please create one first.');
      process.exit(1);
    }

    const dummyProject = {
      title: 'Next-Gen Quantum Trading Engine',
      description: 'We are building a highly concurrent, ultra-low latency trading engine using microservices. This project will expose students to enterprise-grade system architecture and DevOps pipelines.',
      projectTarget: 'Process 1,000,000 transactions per second with <5ms latency.',
      difficulty: 'expert',
      status: 'recruiting',
      companyId: companyUser._id,
      mentorId: companyUser._id,
      scoreReward: 2500,
      certificateReward: true,
      benefits: [
        'Master Kafka and Event-Driven Microservices',
        'Gain real-world experience in high-frequency trading systems',
        'Learn advanced Kubernetes deployment strategies',
        'Direct mentorship from Senior Technical Leads'
      ],
      techStack: ['Node.js', 'Go', 'React', 'Kafka', 'Kubernetes', 'Redis', 'PostgreSQL'],
      requiredRoles: [
        {
          role: 'frontend',
          count: 3,
          description: 'Build the ultra-fast real-time dashboard.',
          responsibilities: 'You will own the React-based trading dashboard. It needs to render live WebSockets data at 60fps without lagging.',
          tasks: [
            'Implement WebSockets for live ticker feeds',
            'Build responsive data grid using ag-Grid',
            'Optimize React re-renders with memoization',
            'Design the dark-mode glassmorphic UI'
          ],
          skills: ['React', 'TypeScript', 'WebSockets', 'TailwindCSS']
        },
        {
          role: 'backend',
          count: 4,
          description: 'Architect the core trading microservices.',
          responsibilities: 'Design and implement the order-matching engine and risk management services using Node.js and Go.',
          tasks: [
            'Build the Order Matching Engine in Go',
            'Implement JWT Auth and Rate Limiting in Node.js',
            'Set up Kafka topics for trade events',
            'Write comprehensive unit tests with Jest'
          ],
          skills: ['Node.js', 'Go', 'Kafka', 'PostgreSQL']
        },
        {
          role: 'devops',
          count: 2,
          description: 'Manage the infrastructure and CI/CD pipelines.',
          responsibilities: 'Ensure 99.99% uptime and zero-downtime deployments using Kubernetes and GitHub Actions.',
          tasks: [
            'Dockerize all microservices',
            'Write Helm charts for Kubernetes deployment',
            'Set up Prometheus & Grafana monitoring',
            'Configure CI/CD pipelines'
          ],
          skills: ['Docker', 'Kubernetes', 'GitHub Actions', 'Terraform']
        }
      ],
    };

    const newProject = new BigProject(dummyProject);
    await newProject.save();

    console.log('Successfully seeded Enterprise Big Project!');
    console.log(`Project Title: ${newProject.title}`);
    console.log(`Project ID: ${newProject._id}`);

    process.exit(0);
  } catch (err) {
    console.error('Error seeding data:', err);
    process.exit(1);
  }
};

seedBigProject();
