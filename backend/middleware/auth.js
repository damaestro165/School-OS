const jwt = require('jsonwebtoken');
const prisma = require('../db/prisma');
const { serializeUser } = require('../utils/prismaAdapters');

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
      include: {
        school: {
          include: {
            currentSession: {
              include: { terms: true },
            },
          },
        },
        subjectLinks: {
          include: { subject: true },
        },
        assignedClassLinks: {
          include: {
            class: {
              include: { classTeacher: true },
            },
          },
        },
      },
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
