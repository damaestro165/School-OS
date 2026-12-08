require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { getEnvironmentSummary } = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const { protect, authorize } = require('./middleware/auth');
const prisma = require('./db/prisma');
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

const PLATFORM_ORIGIN_SUFFIXES = [
  '.localhost',
  '.vercel.app',
  '.netlify.app',
  '.onrender.com',
  '.render.com',
  '.railway.app',
  '.fly.dev',
  '.herokuapp.com',
];

let allowedDomainsCache = { expiresAt: 0, domains: new Set() };

const getConfiguredOrigins = () => {
  const raw = [process.env.CLIENT_URL, process.env.CORS_ORIGINS]
    .filter(Boolean)
    .join(',');
  return raw
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, '').toLowerCase())
    .filter(Boolean);
};

const loadVerifiedTenantDomains = async () => {
  const now = Date.now();
  if (now < allowedDomainsCache.expiresAt) {
    return allowedDomainsCache.domains;
  }
  try {
    const schools = await prisma.school.findMany({
      where: { isActive: true },
      select: { subdomain: true, customDomain: true, customDomainVerified: true },
    });
    const domains = new Set();
    for (const s of schools) {
      if (s.customDomain && s.customDomainVerified) {
        domains.add(String(s.customDomain).toLowerCase());
      }
      if (s.subdomain) {
        domains.add(String(s.subdomain).toLowerCase());
      }
    }
    allowedDomainsCache = { expiresAt: now + 60 * 1000, domains };
    return domains;
  } catch (_err) {
    return allowedDomainsCache.domains;
  }
};

const isOriginAllowed = async (origin) => {
  if (!origin) return true;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch (_err) {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  const normalizedOrigin = `${parsed.protocol}//${parsed.host}`.toLowerCase();

  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    PLATFORM_ORIGIN_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    return true;
  }

  const configuredOrigins = getConfiguredOrigins();
  if (configuredOrigins.includes(normalizedOrigin) || configuredOrigins.includes(hostname)) {
    return true;
  }

  const tenantDomains = await loadVerifiedTenantDomains();
  if (tenantDomains.has(hostname)) {
    return true;
  }

  const hostParts = hostname.split('.');
  if (hostParts.length >= 3 && tenantDomains.has(hostParts[0])) {
    return true;
  }

  return false;
};

app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    isOriginAllowed(origin)
      .then((allowed) => {
        if (allowed) return callback(null, true);
        return callback(new Error('Origin not allowed by CORS'));
      })
      .catch(() => callback(null, false));
  },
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

const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { success: false, error: 'Too many inquiries submitted, please try again later' },
});
app.use('/api/website/public/inquiry', inquiryLimiter);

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

app.get('/health/env', (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return protect(req, res, (err) => {
      if (err) return next(err);
      return authorize('admin')(req, res, () => {
        res.status(200).json({
          success: true,
          status: 'ok',
          environment: getEnvironmentSummary(),
        });
      });
    });
  }
  return res.status(200).json({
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
