const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const morgan = require('morgan');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

dotenv.config();

const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

// ── Ensure upload directories exist ──
const uploadsDir = path.join(__dirname, 'uploads', 'avatars');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ── Global middleware ──
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Database ──
connectDB();

// ── Routes ──
const authRoutes = require('./src/modules/auth/auth.routes');
const { profileRoutes, adminRoutes } = require('./src/modules/user');
const projectRoutes = require('./src/modules/project/project.routes');

app.use('/api/auth', authRoutes);
app.use('/api/users', adminRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/projects', projectRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK' });
});

// ── Error handling ──
app.use(errorHandler);

app.use((req, res) => {
  res.status(404).json({ error: 'not_found', message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});

module.exports = app;
