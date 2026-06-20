const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const morgan = require('morgan');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
const http = require('http');

dotenv.config();

const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');
const initSocket = require('./src/socket');

const app = express();

// ── Ensure upload directories exist ──
const avatarsDir = path.join(__dirname, 'uploads', 'avatars');
const cvsDir = path.join(__dirname, 'uploads', 'cvs');
if (!fs.existsSync(avatarsDir)) fs.mkdirSync(avatarsDir, { recursive: true });
if (!fs.existsSync(cvsDir)) fs.mkdirSync(cvsDir, { recursive: true });

// ── Global middleware ──
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      "frame-ancestors": ["'self'", "http://localhost:3000"],
      "img-src": ["'self'", "data:", "blob:", "http://localhost:5001"],
    },
  },
  frameguard: false, // Allow iframing (controlled by frame-ancestors)
}));
app.use(cors({
  origin: true, // Reflect request origin
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Database ──
connectDB();

// ── Create HTTP server & Socket.IO ──
const server = http.createServer(app);
const io = initSocket(server);

// ── Inject io into req for REST controllers ──
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ── Routes ──
const authRoutes = require('./src/modules/auth/auth.routes');
const { profileRoutes, adminRoutes } = require('./src/modules/user');
const projectRoutes = require('./src/modules/project/project.routes');
const taskRoutes = require('./src/modules/task/task.routes');
const contentRoutes = require('./src/modules/content/content.routes');
const teamRoutes = require('./src/modules/team/team.routes');
const agileRoutes = require('./src/modules/agile/agile.routes');
const messagingRoutes = require('./src/modules/messaging/message.routes');
const bigProjectRoutes = require('./src/modules/big-project/bigProject.routes');
const reportRoutes = require('./src/modules/report/report.routes');
const verificationRoutes = require('./src/modules/verification/verification.routes');
const aiRoutes = require('./src/modules/ai/ai.routes');
const leaderboardRoutes = require('./src/modules/leaderboard/leaderboard.routes');
const contactRoutes = require('./src/modules/contact/contact.routes');
const aboutRoutes = require('./src/modules/about/about.routes');

app.use('/api/auth', authRoutes);
app.use('/api/users', adminRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api', contentRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/agile', agileRoutes);
app.use('/api/messaging', messagingRoutes);
app.use('/api/big-projects', bigProjectRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/verifications', verificationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/about', aboutRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', socketIO: 'attached' });
});

// ── Error handling ──
app.use(errorHandler);

app.use((req, res) => {
  res.status(404).json({ error: 'not_found', message: 'Route not found' });
});

const DEFAULT_PORT = Number(process.env.PORT) || 5000;
const MAX_PORT_ATTEMPTS = 20;

const startServer = (port, attemptsLeft) => {
  server.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
    console.log(`⚡ Socket.IO attached and ready`);
    console.log(`   Environment: ${process.env.NODE_ENV}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      const nextPort = port + 1;
      console.warn(`Port ${port} is in use. Retrying on ${nextPort}...`);
      startServer(nextPort, attemptsLeft - 1);
      return;
    }

    throw err;
  });
};

startServer(DEFAULT_PORT, MAX_PORT_ATTEMPTS);

module.exports = app;
