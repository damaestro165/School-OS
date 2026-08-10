require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { getEnvironmentSummary } = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const { getReadinessReport } = require('./services/readiness');
const authRoutes = require('./routes/auth');
const setupRoutes = require('./routes/setup');
const studentRoutes = require('./routes/students');
const teacherRoutes = require('./routes/teachers');
const feeRoutes = require('./routes/fees');
const attendanceRoutes = require('./routes/attendance');
const resultRoutes = require('./routes/results');
const portalRoutes = require('./routes/portal');
const settingsRoutes = require('./routes/settings');
const announcementRoutes = require('./routes/announcements');
const notificationRoutes = require('./routes/notifications');
const timetableRoutes = require('./routes/timetable');
const websiteRoutes = require('./routes/website');

const app = express();

app.use(helmet());
app.use(cors({
  origin: true,
  credentials: true,
}));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, error: 'Too many login attempts, please try again later' },
});
app.use('/api/auth/login', authLimiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'School OS API is running',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health/ready', async (req, res) => {
  const readiness = await getReadinessReport();
  const statusCode = readiness.ok ? 200 : 503;

  res.status(statusCode).json({
    success: readiness.ok,
    status: readiness.ok ? 'ready' : 'not_ready',
    timestamp: new Date().toISOString(),
    checks: readiness.checks,
  });
});

app.get('/health/env', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    environment: getEnvironmentSummary(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/setup', setupRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api', feeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/website', websiteRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.originalUrl} not found` });
});

app.use(errorHandler);

module.exports = app;
