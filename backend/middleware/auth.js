const jwt = require('jsonwebtoken');
const prisma = require('../db/prisma');
const { serializeUser } = require('../utils/prismaAdapters');

const authUserLiteSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  avatar: true,
  role: true,
  status: true,
  isActive: true,
};

const authUserSelect = {
  ...authUserLiteSelect,
  schoolId: true,
  permissions: true,
  studentRecordId: true,
  emergencyContactName: true,
  emergencyContactRole: true,
  emergencyContactPhone: true,
  createdAt: true,
  updatedAt: true,
  school: {
    select: {
      id: true,
      name: true,
      subdomain: true,
      customDomain: true,
      customDomainVerified: true,
      customDomainVerifiedAt: true,
      domainStatus: true,
      logo: true,
      primaryColor: true,
      secondaryColor: true,
      motto: true,
      address: true,
      phone: true,
      email: true,
      aboutUs: true,
      currentSessionId: true,
      currentTerm: true,
      totalStudents: true,
      totalTeachers: true,
      isActive: true,
      setupComplete: true,
      createdAt: true,
      updatedAt: true,
      currentSession: {
        include: { terms: true },
      },
    },
  },
  subjectLinks: {
    include: { subject: true },
  },
  studentRecord: true,
  assignedClassLinks: {
    include: {
      class: {
        include: { classTeacher: { select: authUserLiteSelect } },
      },
    },
  },
};

exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, error: 'Not authorized, no token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: authUserSelect,
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, error: 'User not found or inactive' });
    }

    req.user = {
      ...serializeUser(user),
      id: user.id,
      schoolId: user.schoolId,
      studentRecordId: user.studentRecordId,
    };

    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Not authorized, invalid token' });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Role '${req.user.role}' is not authorized to access this resource`,
      });
    }
    next();
  };
};

exports.authorizeStudentRecordAccess = (paramName = 'studentId') => {
  return (req, res, next) => {
    if (req.user.role !== 'student') {
      return next();
    }

    if (!req.user.studentRecordId || req.user.studentRecordId !== req.params[paramName]) {
      return res.status(403).json({
        success: false,
        error: 'Students can only access their own records',
      });
    }

    next();
  };
};

exports.authorizeResultAccess = (paramName = 'id') => {
  return async (req, res, next) => {
    if (req.user.role !== 'student') {
      return next();
    }

    try {
      const result = await prisma.result.findFirst({
        where: {
          id: req.params[paramName],
          schoolId: req.user.schoolId,
        },
        select: {
          id: true,
          studentId: true,
          isApproved: true,
        },
      });

      if (!result) {
        return res.status(404).json({ success: false, error: 'Result not found' });
      }

      if (!req.user.studentRecordId || result.studentId !== req.user.studentRecordId) {
        return res.status(403).json({
          success: false,
          error: 'Students can only access their own results',
        });
      }

      if (!result.isApproved) {
        return res.status(403).json({
          success: false,
          error: 'This result has not been approved yet',
        });
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};
