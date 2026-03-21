const dns = require('dns').promises;
const prisma = require('../db/prisma');
const {
  buildSessionTermsInput,
  normalizeOptionalDate,
  serializeClass,
  serializeSchool,
  serializeSession,
  serializeSubject,
  toClassLevelEnum,
  toDomainStatusEnum,
  toTermEnum,
  toTermLabel,
} = require('../utils/prismaAdapters');

const normalizeDnsValue = (value = '') => value.toLowerCase().trim().replace(/\.$/, '');

const getExpectedDomainTargets = () => {
  const cnameTarget = normalizeDnsValue(
    process.env.CUSTOM_DOMAIN_CNAME_TARGET ||
      process.env.APP_CNAME_TARGET ||
      ''
  );
  const aRecords = (process.env.CUSTOM_DOMAIN_A_RECORDS || process.env.APP_A_RECORDS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  return { cnameTarget, aRecords };
};

const getDomainVerificationConfig = () => {
  const targets = getExpectedDomainTargets();
  return {
    enabled: Boolean(targets.cnameTarget || targets.aRecords.length > 0),
    ...targets,
  };
};

// @desc  Get public school portal data
// @route GET /api/portal
// @access Public (uses detectSchool middleware)
exports.getPortalData = async (req, res, next) => {
  try {
    const school = req.school;
    const totalClasses = await prisma.class.count({
      where: { schoolId: school._id, isActive: true },
    });

    res.status(200).json({
      success: true,
      data: {
        name: school.name,
        logo: school.logo,
        primaryColor: school.primaryColor,
        secondaryColor: school.secondaryColor,
        motto: school.motto,
        address: school.address,
        phone: school.phone,
        email: school.email,
        aboutUs: school.aboutUs,
        stats: {
          totalStudents: school.totalStudents,
          totalTeachers: school.totalTeachers,
          totalClasses,
          currentSession: school.currentSession?.name || null,
          currentTerm: school.currentTerm,
        },
      },
    });
  } catch (err) { next(err); }
};

// @desc  Get school settings (admin)
// @route GET /api/settings
// @access Private (admin)
exports.getSettings = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const [school, sessions, classes, subjects] = await Promise.all([
      prisma.school.findUnique({
        where: { id: schoolId },
        include: {
          currentSession: {
            include: { terms: true },
          },
        },
      }),
      prisma.session.findMany({
        where: { schoolId },
        include: { terms: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.class.findMany({
        where: { schoolId, isActive: true },
        include: { classTeacher: true },
        orderBy: [{ level: 'asc' }, { name: 'asc' }],
      }),
      prisma.subject.findMany({
        where: { schoolId, isActive: true },
        orderBy: { name: 'asc' },
      }),
    ]);
    res.status(200).json({
      success: true,
      data: {
        school: serializeSchool(school),
        sessions: sessions.map(serializeSession),
        classes: classes.map(serializeClass),
        subjects: subjects.map(serializeSubject),
        domainVerification: getDomainVerificationConfig(),
      },
    });
  } catch (err) { next(err); }
};

// @desc  Get dashboard aggregate stats (admin)
// @route GET /api/settings/dashboard
// @access Private (admin)
exports.getDashboardStats = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    const [school, totalStudents, totalTeachers, totalClasses, subjectsCount, classesWithoutTeachers, teachersWithSubjects, activeClasses, feeClassRows, pendingCount, pendingClassRows, latestStudents, latestPayments, attendanceCounts] = await Promise.all([
      prisma.school.findUnique({
        where: { id: schoolId },
        select: { name: true, totalStudents: true, totalTeachers: true, currentTerm: true },
      }),
      prisma.student.count({ where: { schoolId, isActive: true } }),
      prisma.user.count({ where: { schoolId, role: 'TEACHER', isActive: true } }),
      prisma.class.count({ where: { schoolId, isActive: true } }),
      prisma.subject.count({ where: { schoolId, isActive: true } }),
      prisma.class.count({ where: { schoolId, isActive: true, classTeacherId: null } }),
      prisma.teacherSubjectAssignment.groupBy({
        by: ['teacherId'],
        where: {
          teacher: { schoolId, role: 'TEACHER', isActive: true },
        },
      }),
      prisma.class.findMany({ where: { schoolId, isActive: true }, select: { id: true, name: true } }),
      prisma.fee.findMany({ where: { schoolId, isActive: true }, select: { classId: true, amount: true } }),
      prisma.result.count({ where: { schoolId, isApproved: false } }),
      prisma.result.findMany({
        where: { schoolId, isApproved: false },
        select: {
          classId: true,
          updatedAt: true,
          class: { select: { name: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.student.findMany({
        where: { schoolId },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: { id: true, firstName: true, lastName: true, createdAt: true },
      }),
      prisma.payment.findMany({
        where: { schoolId },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: {
          id: true,
          amount: true,
          createdAt: true,
          student: { select: { firstName: true, lastName: true } },
        },
      }),
      prisma.attendanceRecord.groupBy({
        by: ['status'],
        where: { attendance: { schoolId } },
        _count: { _all: true },
      }),
    ]);

    const outstandingFees = feeClassRows.reduce((sum, fee) => sum + Number(fee.amount || 0), 0);

    const attendanceTotal = attendanceCounts.reduce((sum, row) => sum + row._count._all, 0);
    const presentCount = attendanceCounts
      .filter((row) => row.status === 'PRESENT')
      .reduce((sum, row) => sum + row._count._all, 0);
    const averageAttendance = attendanceTotal > 0 ? Math.round((presentCount / attendanceTotal) * 100) : 0;

    const groupedPendingClasses = Object.values(
      pendingClassRows.reduce((acc, row) => {
        if (!acc[row.classId]) {
          acc[row.classId] = {
            classId: row.classId,
            className: row.class?.name || 'Unassigned Class',
            submissions: 0,
            latestSubmittedAt: row.updatedAt,
          };
        }
        acc[row.classId].submissions += 1;
        if (new Date(row.updatedAt) > new Date(acc[row.classId].latestSubmittedAt)) {
          acc[row.classId].latestSubmittedAt = row.updatedAt;
        }
        return acc;
      }, {})
    )
      .sort((a, b) => new Date(b.latestSubmittedAt) - new Date(a.latestSubmittedAt))
      .slice(0, 4);

    const pendingResults = {
      count: pendingCount,
      classes: groupedPendingClasses,
    };

    const recentActivities = [
      ...latestStudents.map((student) => ({
        id: `s_${student.id}`,
        action: `New Enrollment: ${student.firstName} ${student.lastName}`,
        author: 'Admin',
        time: new Date(student.createdAt).toLocaleDateString(),
      })),
      ...latestPayments.map((payment) => ({
        id: `p_${payment.id}`,
        action: `Fee Payment: $${Number(payment.amount)} collected`,
        author: payment.student ? `${payment.student.firstName} ${payment.student.lastName}` : 'Student',
        time: new Date(payment.createdAt).toLocaleDateString(),
      })),
    ]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 5);

    const feeClassIds = new Set(feeClassRows.map((fee) => fee.classId));
    const classesMissingFees = activeClasses.filter((cls) => !feeClassIds.has(cls.id)).length;

    const operationalAlerts = [
      { id: 'classes-without-teachers', label: 'Classes without teachers', count: classesWithoutTeachers, severity: classesWithoutTeachers > 0 ? 'warning' : 'success' },
      { id: 'classes-missing-fees', label: 'Classes without fee setup', count: classesMissingFees, severity: classesMissingFees > 0 ? 'warning' : 'success' },
      { id: 'teachers-without-subjects', label: 'Teachers without subject load', count: Math.max(totalTeachers - teachersWithSubjects.length, 0), severity: totalTeachers - teachersWithSubjects.length > 0 ? 'warning' : 'success' },
      { id: 'subjects-created', label: 'Subjects configured', count: subjectsCount, severity: subjectsCount > 0 ? 'success' : 'warning' },
    ];

    res.status(200).json({
      success: true,
      data: {
        totalEnrollment: totalStudents || school?.totalStudents || 0,
        outstandingFees,
        averageAttendance,
        activeStaff: totalTeachers || school?.totalTeachers || 0,
        term: toTermLabel(school?.currentTerm),
        pendingResults,
        recentActivities: recentActivities.length > 0
          ? recentActivities
          : [
              { id: 1, action: 'School Account Created', author: 'System', time: new Date().toLocaleDateString() },
              { id: 2, action: 'Dashboard Ready', author: 'System', time: new Date().toLocaleDateString() },
            ],
        operationalAlerts,
      }
    });
  } catch (err) { next(err); }
};

// @desc  Get student dashboard stats
// @route GET /api/portal/student/dashboard
// @access Private (student)
exports.getStudentDashboardStats = async (req, res, next) => {
  try {
    const schoolId = req.user.school._id || req.user.school;
    const studentId = req.user.studentRecord;
    
    // In a mature app, we fetch from Student, Attendance, Result models
    res.status(200).json({
      success: true,
      data: {
        attendancePercent: 96.5,
        currentRank: "Top 5%",
        outstandingFees: 0,
        announcements: [
          { title: "Mid-Term Break", date: "Oct 30", preview: "School will be closed..." }
        ],
        upcomingAssessments: [
          { subject: "Mathematics", type: "Mid-term Exam", date: "Nov 5, 2023", time: "09:00 AM", status: "Upcoming", badge: "warning" },
          { subject: "Physics", type: "Lab Report", date: "Nov 8, 2023", time: "11:30 AM", status: "Pending", badge: "info" }
        ],
        schedule: [
          { id: 1, subject: "Mathematics", teacher: "Mr. Anderson", room: "Room 101", day: "Monday", time: "08:00 AM - 09:30 AM", type: "Lecture", color: "blue" },
          { id: 2, subject: "Physics", teacher: "Dr. Roberts", room: "Lab 3", day: "Monday", time: "10:00 AM - 11:30 AM", type: "Laboratory", color: "purple" }
        ]
      }
    });
  } catch (err) { next(err); }
};

// @desc  Update school profile
// @route PUT /api/settings/school
// @access Private (admin)
exports.updateSchoolProfile = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { name, address, phone, email, motto, aboutUs, primaryColor, secondaryColor, currentTerm, customDomain } = req.body;

    const updatePayload = {
      name,
      address,
      phone,
      email,
      motto,
      aboutUs,
      primaryColor,
      secondaryColor,
      currentTerm,
    };

    if (typeof customDomain === 'string') {
      const normalizedDomain = customDomain.trim().toLowerCase();

      if (normalizedDomain) {
        const existingSchool = await prisma.school.findFirst({
          where: {
            id: { not: schoolId },
          customDomain: normalizedDomain,
          },
        });

        if (existingSchool) {
          return res.status(400).json({ success: false, error: 'This custom domain is already assigned to another school' });
        }

        updatePayload.customDomain = normalizedDomain;
        updatePayload.customDomainVerified = false;
        updatePayload.customDomainVerifiedAt = null;
        updatePayload.domainStatus = toDomainStatusEnum('pending_verification');
      } else {
        updatePayload.customDomain = null;
        updatePayload.customDomainVerified = false;
        updatePayload.customDomainVerifiedAt = null;
        updatePayload.domainStatus = toDomainStatusEnum('subdomain_only');
      }
    }

    if (currentTerm) {
      updatePayload.currentTerm = toTermEnum(currentTerm);
    }

    const school = await prisma.school.update({
      where: { id: schoolId },
      data: updatePayload,
      include: {
        currentSession: {
          include: { terms: true },
        },
      },
    });
    res.status(200).json({ success: true, data: serializeSchool(school), message: 'School profile updated' });
  } catch (err) { next(err); }
};

// @desc  Create class
// @route POST /api/settings/classes
// @access Private (admin)
exports.createClass = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const cls = await prisma.class.create({
      data: {
        schoolId,
        name: req.body.name,
        level: toClassLevelEnum(req.body.level),
      },
      include: { classTeacher: true },
    });
    res.status(201).json({ success: true, data: serializeClass(cls) });
  } catch (err) { next(err); }
};

// @desc  Create subject
// @route POST /api/settings/subjects
// @access Private (admin)
exports.createSubject = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const subject = await prisma.subject.create({
      data: {
        schoolId,
        name: req.body.name,
        code: req.body.code || null,
      },
    });
    res.status(201).json({ success: true, data: serializeSubject(subject) });
  } catch (err) { next(err); }
};

// @desc  Delete class
// @route DELETE /api/settings/classes/:id
// @access Private (admin)
exports.deleteClass = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    await prisma.class.updateMany({
      where: { id: req.params.id, schoolId },
      data: { isActive: false },
    });
    res.status(200).json({ success: true, message: 'Class removed' });
  } catch (err) { next(err); }
};

// @desc  Delete subject
// @route DELETE /api/settings/subjects/:id
// @access Private (admin)
exports.deleteSubject = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    await prisma.subject.updateMany({
      where: { id: req.params.id, schoolId },
      data: { isActive: false },
    });
    res.status(200).json({ success: true, message: 'Subject removed' });
  } catch (err) { next(err); }
};

// @desc  Verify school custom domain
// @route POST /api/settings/school/verify-domain
// @access Private (admin)
exports.verifyCustomDomain = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      include: {
        currentSession: {
          include: { terms: true },
        },
      },
    });

    if (!school) {
      return res.status(404).json({ success: false, error: 'School not found' });
    }

    if (!school.customDomain) {
      return res.status(400).json({ success: false, error: 'No custom domain configured for this school' });
    }

    const { cnameTarget, aRecords: expectedARecords } = getExpectedDomainTargets();
    if (!cnameTarget && expectedARecords.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Custom domain verification is unavailable until hosting is configured',
      });
    }

    let resolvedCname = [];
    let resolvedARecords = [];

    try {
      resolvedCname = (await dns.resolveCname(school.customDomain)).map(normalizeDnsValue);
    } catch (err) {
      if (!['ENODATA', 'ENOTFOUND', 'ENOTIMP', 'ENOTSUP'].includes(err.code)) {
        throw err;
      }
    }

    try {
      resolvedARecords = await dns.resolve4(school.customDomain);
    } catch (err) {
      if (!['ENODATA', 'ENOTFOUND', 'ENOTIMP', 'ENOTSUP'].includes(err.code)) {
        throw err;
      }
    }

    const cnameMatched = cnameTarget ? resolvedCname.includes(cnameTarget) : false;
    const aRecordMatched = expectedARecords.length > 0
      ? resolvedARecords.some((record) => expectedARecords.includes(record))
      : false;
    const verified = cnameMatched || aRecordMatched;

    const updatedSchool = await prisma.school.update({
      where: { id: schoolId },
      data: {
        customDomainVerified: verified,
        customDomainVerifiedAt: verified ? new Date() : null,
        domainStatus: verified ? toDomainStatusEnum('verified') : toDomainStatusEnum('pending_verification'),
      },
      include: {
        currentSession: {
          include: { terms: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      verified,
      message: verified
        ? 'Custom domain verified successfully'
        : 'Custom domain is not pointing to the expected target yet',
      data: serializeSchool(updatedSchool),
      diagnostics: {
        customDomain: updatedSchool.customDomain,
        expected: {
          cnameTarget: cnameTarget || null,
          aRecords: expectedARecords,
        },
        actual: {
          cname: resolvedCname,
          aRecords: resolvedARecords,
        },
      },
    });
  } catch (err) { next(err); }
};

// @desc  Create session
// @route POST /api/settings/sessions
// @access Private (admin)
exports.createSession = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { name, startDate, endDate, isActive = false, terms = [] } = req.body;

    const session = await prisma.$transaction(async (tx) => {
      const createdSession = await tx.session.create({
        data: {
          schoolId,
          name,
          startDate: normalizeOptionalDate(startDate),
          endDate: normalizeOptionalDate(endDate),
          isActive: Boolean(isActive),
          terms: {
            create: buildSessionTermsInput(terms),
          },
        },
        include: { terms: true },
      });

      if (createdSession.isActive) {
        await tx.session.updateMany({
          where: { schoolId, id: { not: createdSession.id } },
          data: { isActive: false },
        });

        await tx.school.update({
          where: { id: schoolId },
          data: {
            currentSessionId: createdSession.id,
            currentTerm: createdSession.terms?.[0]?.name || 'FIRST_TERM',
          },
        });
      }

      return createdSession;
    });

    res.status(201).json({ success: true, data: serializeSession(session), message: 'Session created successfully' });
  } catch (err) { next(err); }
};

// @desc  Update session
// @route PUT /api/settings/sessions/:id
// @access Private (admin)
exports.updateSession = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { name, startDate, endDate, terms = [], isActive } = req.body;

    const existing = await prisma.session.findFirst({
      where: { id: req.params.id, schoolId },
      include: { terms: true },
    });

    if (!existing) return res.status(404).json({ success: false, error: 'Session not found' });

    const session = await prisma.$transaction(async (tx) => {
      await tx.sessionTerm.deleteMany({ where: { sessionId: existing.id } });

      const updatedSession = await tx.session.update({
        where: { id: existing.id },
        data: {
          name,
          startDate: normalizeOptionalDate(startDate),
          endDate: normalizeOptionalDate(endDate),
          ...(typeof isActive === 'boolean' ? { isActive } : {}),
          terms: {
            create: buildSessionTermsInput(terms),
          },
        },
        include: { terms: true },
      });

      if (updatedSession.isActive) {
        await tx.session.updateMany({
          where: { schoolId, id: { not: updatedSession.id } },
          data: { isActive: false },
        });
        await tx.school.update({
          where: { id: schoolId },
          data: { currentSessionId: updatedSession.id },
        });
      }

      return updatedSession;
    });

    res.status(200).json({ success: true, data: serializeSession(session), message: 'Session updated successfully' });
  } catch (err) { next(err); }
};

// @desc  Activate session/term
// @route PUT /api/settings/sessions/:id/activate
// @access Private (admin)
exports.activateSession = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { termName } = req.body;

    const session = await prisma.$transaction(async (tx) => {
      const existing = await tx.session.findFirst({
        where: { id: req.params.id, schoolId },
        include: { terms: true },
      });
      if (!existing) return null;

      await tx.session.updateMany({
        where: { schoolId },
        data: { isActive: false },
      });

      const activated = await tx.session.update({
        where: { id: existing.id },
        data: { isActive: true },
        include: { terms: true },
      });

      await tx.school.update({
        where: { id: schoolId },
        data: {
          currentSessionId: activated.id,
          currentTerm: toTermEnum(termName || toTermLabel(activated.terms?.[0]?.name || 'FIRST_TERM')),
        },
      });

      return activated;
    });

    if (!session) return res.status(404).json({ success: false, error: 'Session not found' });

    res.status(200).json({ success: true, data: serializeSession(session), message: 'Session activated successfully' });
  } catch (err) { next(err); }
};
