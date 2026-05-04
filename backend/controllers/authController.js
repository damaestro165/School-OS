const prisma = require('../db/prisma');
const {
  comparePassword,
  hashPassword,
  serializeUser,
  signJwt,
} = require('../utils/prismaAdapters');
const { resolveSchool } = require('../middleware/detectSchool');

const authUserInclude = {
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
  studentRecord: true,
  assignedClassLinks: {
    include: {
      class: {
        include: { classTeacher: true },
      },
    },
  },
};

const TEMP_PASSWORD_PERMISSION = 'must_change_password';

const sendTokenResponse = (user, statusCode, res) => {
  const token = signJwt(user);
  res.status(statusCode).json({
    success: true,
    token,
    data: {
      user: serializeUser(user),
    },
  });
};

exports.login = async (req, res, next) => {
  try {
    const { identifier, email, password } = req.body;
    const rawIdentifier = String(identifier || email || '').trim();

    if (!rawIdentifier || !password) {
      return res.status(400).json({ success: false, error: 'Please provide your email or student ID and password' });
    }

    const normalizedIdentifier = rawIdentifier.toLowerCase();
    const normalizedStudentId = rawIdentifier.toUpperCase();
    const resolvedSchool = await resolveSchool(req);
    let user = null;

    if (resolvedSchool) {
      user = await prisma.user.findFirst({
        where: {
          schoolId: resolvedSchool.id,
          OR: [
            { email: normalizedIdentifier },
            { studentRecord: { studentId: normalizedStudentId } },
          ],
        },
        include: authUserInclude,
      });
    } else {
      const matches = await prisma.user.findMany({
        where: {
          OR: [
            { email: normalizedIdentifier },
            { studentRecord: { studentId: normalizedStudentId } },
          ],
        },
        include: authUserInclude,
        take: 2,
      });

      if (matches.length > 1) {
        return res.status(400).json({
          success: false,
          error: 'Multiple schools use this email. Sign in from your school domain or provide the school subdomain.',
        });
      }

      user = matches[0] || null;
    }

    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, error: 'Your account has been deactivated' });
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: authUserInclude,
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.status(200).json({ success: true, data: serializeUser(user) });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'Current password and new password are required' });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, error: 'New password must be at least 6 characters long' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const isMatch = await comparePassword(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Current password is incorrect' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(newPassword),
        permissions: (user.permissions || []).filter((permission) => permission !== TEMP_PASSWORD_PERMISSION),
      },
      include: authUserInclude,
    });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      data: {
        user: serializeUser(updatedUser),
      },
    });
  } catch (err) {
    next(err);
  }
};
