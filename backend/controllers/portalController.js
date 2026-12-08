const dns = require('dns').promises;
const prisma = require('../db/prisma');
const { createAuditLog } = require('../utils/auditLog');
const { ensureSubjectIds } = require('../utils/tenantValidation');
const {
  buildSessionTermsInput,
  normalizeOptionalDate,
  serializeClass,
  serializeDepartment,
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

const formatCurrency = (value) => Number(value || 0);

const formatAnnouncementPriority = (value = 'GENERAL') => String(value).toLowerCase();

const startOfDay = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
};

const startOfMonth = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date;
};

const buildRecentMonthBuckets = (monthCount = 6, today = new Date()) => {
  const currentMonth = startOfMonth(today);
  return Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(currentMonth);
    date.setMonth(currentMonth.getMonth() - (monthCount - 1 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return {
      key,
      date,
      month: date.toLocaleString('en-US', { month: 'short' }),
      label: date.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
    };
  });
};

const findDateActiveSessionTerm = (sessions = [], today = new Date()) => {
  const currentDay = startOfDay(today);
  if (!currentDay) return null;

  for (const session of sessions) {
    for (const term of session.terms || []) {
      const start = startOfDay(term.startDate);
      const end = startOfDay(term.endDate);
      if (start && end && start <= currentDay && currentDay <= end) {
        return { sessionId: session.id, termName: term.name };
      }
    }
  }

  return null;
};

const calculateOutstandingBalances = async (schoolId, feeRows = []) => {
  const feeGroups = new Map();

  for (const fee of feeRows) {
    const key = [fee.classId, fee.sessionId || '', fee.term || ''].join(':');
    const current = feeGroups.get(key) || {
      classId: fee.classId,
      sessionId: fee.sessionId,
      term: fee.term,
      amount: 0,
    };
    current.amount += Number(fee.amount || 0);
    feeGroups.set(key, current);
  }

  const classIds = Array.from(new Set(Array.from(feeGroups.values()).map((f) => f.classId).filter(Boolean)));
  if (!classIds.length) return 0;

  const [students, paymentSums] = await Promise.all([
    prisma.student.findMany({
      where: { schoolId, classId: { in: classIds }, status: 'active', isActive: true },
      select: { id: true, classId: true },
    }),
    prisma.payment.groupBy({
      by: ['studentId', 'sessionId', 'term'],
      where: {
        schoolId,
        status: 'success',
        student: { classId: { in: classIds }, status: 'active', isActive: true },
      },
      _sum: { amount: true },
    }),
  ]);

  const studentsByClass = new Map();
  for (const student of students) {
    const list = studentsByClass.get(student.classId) || [];
    list.push(student.id);
    studentsByClass.set(student.classId, list);
  }

  const paidByStudentSessionTerm = new Map();
  const paidByStudentTotal = new Map();
  for (const row of paymentSums) {
    const amt = Number(row._sum?.amount || 0);
    paidByStudentSessionTerm.set(`${row.studentId}:${row.sessionId}:${row.term}`, amt);
    paidByStudentTotal.set(row.studentId, (paidByStudentTotal.get(row.studentId) || 0) + amt);
  }

  let totalOutstanding = 0;
  for (const fee of feeGroups.values()) {
    const classStudentIds = studentsByClass.get(fee.classId) || [];
    for (const studentId of classStudentIds) {
      const paid = fee.sessionId && fee.term
        ? (paidByStudentSessionTerm.get(`${studentId}:${fee.sessionId}:${fee.term}`) || 0)
        : (paidByStudentTotal.get(studentId) || 0);
      totalOutstanding += Math.max(fee.amount - paid, 0);
    }
  }

  return totalOutstanding;
};

const buildStudentAttendanceSummary = (attendanceRows = [], studentId) => {
  const studentRecords = attendanceRows
    .map((attendance) => {
      const record = attendance.records.find((item) => item.studentId === studentId);
      return record
        ? {
            date: attendance.date,
            status: record.status,
          }
        : null;
    })
    .filter(Boolean);

  const totalDays = studentRecords.length;
  const presentDays = studentRecords.filter((record) => record.status === 'PRESENT').length;
  const absentDays = totalDays - presentDays;

  return {
    totalDays,
    presentDays,
    absentDays,
    attendanceRate: totalDays > 0 ? Number(((presentDays / totalDays) * 100).toFixed(1)) : 0,
    lastMarkedAt: studentRecords[0]?.date || null,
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
    const [school, sessions, classes, subjects, departments] = await Promise.all([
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
        include: {
          classTeacher: true,
          subjectAllocations: {
            include: { subject: true },
          },
        },
        orderBy: [{ level: 'asc' }, { name: 'asc' }],
      }),
      prisma.subject.findMany({
        where: { schoolId, isActive: true },
        orderBy: { name: 'asc' },
      }),
      prisma.department.findMany({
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
        departments: departments.map(serializeDepartment),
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

    const monthBuckets = buildRecentMonthBuckets(6);
    const firstTrendMonth = monthBuckets[0].date;

    const [school, totalStudents, totalTeachers, totalClasses, subjectsCount, classesWithoutTeachers, teachersWithSubjects, activeClasses, feeClassRows, pendingCount, pendingClassRows, latestStudents, latestPayments, attendanceCounts, maleStudents, femaleStudents, trendPayments, enrollmentStudents] = await Promise.all([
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
      prisma.fee.findMany({ where: { schoolId, isActive: true }, select: { classId: true, sessionId: true, term: true, amount: true } }),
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
      prisma.student.count({ where: { schoolId, isActive: true, gender: 'MALE' } }),
      prisma.student.count({ where: { schoolId, isActive: true, gender: 'FEMALE' } }),
      prisma.payment.findMany({
        where: {
          schoolId,
          status: 'success',
          paymentDate: { gte: firstTrendMonth },
        },
        select: { amount: true, paymentDate: true },
      }),
      prisma.student.findMany({
        where: { schoolId, isActive: true },
        select: { id: true, admissionDate: true, createdAt: true },
      }),
    ]);

    const outstandingFees = await calculateOutstandingBalances(schoolId, feeClassRows);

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

    const collectionTrendMap = trendPayments.reduce((acc, payment) => {
      const date = new Date(payment.paymentDate);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      acc.set(key, (acc.get(key) || 0) + Number(payment.amount || 0));
      return acc;
    }, new Map());

    const collectionTrend = monthBuckets.map((bucket) => ({
      month: bucket.month,
      label: bucket.label,
      collected: collectionTrendMap.get(bucket.key) || 0,
    }));

    const enrollmentTrend = monthBuckets.map((bucket) => ({
      month: bucket.month,
      label: bucket.label,
      count: enrollmentStudents.filter((student) => {
        const effectiveDate = student.admissionDate || student.createdAt;
        return effectiveDate && startOfMonth(effectiveDate) <= bucket.date;
      }).length,
    }));

    res.status(200).json({
      success: true,
      data: {
        totalEnrollment: totalStudents || school?.totalStudents || 0,
        maleStudents,
        femaleStudents,
        collectionTrend,
        enrollmentTrend,
        outstandingFees,
        averageAttendance,
        activeStaff: totalTeachers || school?.totalTeachers || 0,
        subjectsConfigured: subjectsCount,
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
    const schoolId = req.user.schoolId;
    const studentId = req.user.studentRecordId || req.user.studentRecord?._id;

    if (!studentId) {
      return res.status(404).json({
        success: false,
        error: 'This account is not linked to a student record yet',
      });
    }

    const student = await prisma.student.findFirst({
      where: {
        id: studentId,
        schoolId,
        isActive: true,
      },
      include: {
        class: {
          include: {
            classTeacher: true,
          },
        },
        school: {
          include: {
            currentSession: {
              include: { terms: true },
            },
          },
        },
      },
    });

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student record not found' });
    }

    const currentSessionId = student.school.currentSessionId;
    const currentTerm = student.school.currentTerm;

    const classTeacherId = student.class?.classTeacherId;
    const ttTeachers = await prisma.timetableEntry.findMany({
      where: { schoolId, classId: student.classId },
      select: { teacherId: true },
    });
    const caTeachers = await prisma.teacherClassAssignment.findMany({
      where: { classId: student.classId },
      select: { teacherId: true },
    });
    const relevantTeacherIds = Array.from(new Set([
      classTeacherId,
      ...ttTeachers.map((t) => t.teacherId),
      ...caTeachers.map((t) => t.teacherId),
    ].filter(Boolean)));

    const [
      attendanceRows,
      feeRows,
      paymentRows,
      resultRows,
      announcements,
      timetableEntries,
    ] = await Promise.all([
      prisma.attendance.findMany({
        where: {
          schoolId,
          ...(currentSessionId ? { sessionId: currentSessionId } : {}),
          ...(currentTerm ? { term: currentTerm } : {}),
          records: {
            some: {
              studentId,
            },
          },
        },
        include: {
          records: {
            where: { studentId },
            select: { studentId: true, status: true },
          },
        },
        orderBy: { date: 'desc' },
      }),
      prisma.fee.findMany({
        where: {
          schoolId,
          classId: student.classId,
          isActive: true,
          ...(currentSessionId ? { sessionId: currentSessionId } : {}),
          ...(currentTerm ? { term: currentTerm } : {}),
        },
        include: {
          session: {
            include: { terms: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payment.findMany({
        where: {
          schoolId,
          studentId,
          status: 'success',
          ...(currentSessionId ? { sessionId: currentSessionId } : {}),
        },
        include: {
          session: {
            include: { terms: true },
          },
        },
        orderBy: { paymentDate: 'desc' },
      }),
      prisma.result.findMany({
        where: {
          schoolId,
          studentId,
          ...(currentSessionId ? { sessionId: currentSessionId } : {}),
          ...(currentTerm ? { term: currentTerm } : {}),
        },
        include: {
          session: {
            include: { terms: true },
          },
          class: true,
          scores: {
            include: {
              subject: true,
            },
          },
        },
        orderBy: [{ isApproved: 'desc' }, { updatedAt: 'desc' }],
      }),
      prisma.announcement.findMany({
        where: {
          schoolId,
          isPublished: true,
          audience: { in: ['ALL', 'STUDENTS'] },
          OR: [
            { publishedBy: { role: 'ADMIN' } },
            { publishedById: { in: relevantTeacherIds } },
          ],
        },
        orderBy: { publishedAt: 'desc' },
        take: 4,
      }),
      prisma.timetableEntry.findMany({
        where: {
          schoolId,
          classId: student.classId,
          status: 'approved',
        },
        include: {
          subject: true,
          teacher: true,
        },
        orderBy: [
          { day: 'asc' },
          { time: 'asc' },
        ],
      }),
    ]);

    const attendance = buildStudentAttendanceSummary(attendanceRows, studentId);
    const expectedFees = feeRows.reduce((sum, fee) => sum + formatCurrency(fee.amount), 0);
    const paidAmount = paymentRows
      .filter((payment) => !currentTerm || payment.term === currentTerm)
      .reduce((sum, payment) => sum + formatCurrency(payment.amount), 0);
    const outstandingFees = Math.max(expectedFees - paidAmount, 0);

    const latestApprovedResult = resultRows.find((result) => result.isApproved) || null;

    res.status(200).json({
      success: true,
      data: {
        student: {
          _id: student.id,
          firstName: student.firstName,
          lastName: student.lastName,
          fullName: `${student.firstName} ${student.lastName}`.trim(),
          studentId: student.studentId || null,
          className: student.class?.name || 'Unassigned class',
          classLevel: student.class?.level || null,
          status: student.status,
          admissionDate: student.admissionDate,
          classTeacher: student.class?.classTeacher
            ? `${student.class.classTeacher.firstName} ${student.class.classTeacher.lastName}`.trim()
            : 'Not assigned',
        },
        guardian: {
          name: student.parentName || 'Not recorded',
          phone: student.parentPhone || '',
          email: student.parentEmail || '',
          address: student.parentAddress || '',
        },
        schoolContact: {
          name: student.school.name,
          phone: student.school.phone || '',
          email: student.school.email || '',
          address: student.school.address || '',
          motto: student.school.motto || '',
        },
        currentTerm: toTermLabel(currentTerm),
        schedule: timetableEntries.map((entry) => ({
          id: entry.id,
          day: entry.day,
          time: entry.time,
          subject: entry.subject?.name || 'Unknown Subject',
          teacher: entry.teacher ? `${entry.teacher.firstName} ${entry.teacher.lastName}`.trim() : 'No Teacher',
          room: entry.room || 'No Room',
        })),
        attendance: {
          ...attendance,
          trendLabel: attendance.attendanceRate >= 75 ? 'On track' : 'Needs attention',
        },
        fees: {
          expectedAmount: expectedFees,
          paidAmount,
          outstandingAmount: outstandingFees,
          status: outstandingFees > 0 ? 'payment_due' : 'settled',
          items: feeRows.flatMap((fee) => {
            const items = Array.isArray(fee.items) && fee.items.length
              ? fee.items
              : [{ name: fee.description || 'School Fees', amount: fee.amount }];

            return items.map((item, index) => ({
              id: `${fee.id}-${index}`,
              description: item.name || fee.description || 'School Fees',
              amount: formatCurrency(item.amount),
              term: toTermLabel(fee.term),
              sessionName: fee.session?.name || null,
            }));
          }),
          recentPayments: paymentRows.slice(0, 4).map((payment) => ({
            id: payment.id,
            amount: formatCurrency(payment.amount),
            paymentDate: payment.paymentDate,
            paymentMethod: payment.paymentMethod,
            receiptNumber: payment.receiptNumber,
            term: toTermLabel(payment.term),
            sessionName: payment.session?.name || null,
          })),
        },
        performance: {
          approvedCount: resultRows.filter((result) => result.isApproved).length,
          pendingCount: resultRows.filter((result) => !result.isApproved).length,
          latestResultId: latestApprovedResult?.id || null,
          averageScore: Number(latestApprovedResult?.averageScore || 0),
          totalScore: Number(latestApprovedResult?.totalScore || 0),
          position: latestApprovedResult?.position || null,
          comment: latestApprovedResult?.comment || '',
          reviewStatus: latestApprovedResult?.reviewStatus || null,
          sessionName: latestApprovedResult?.session?.name || null,
          subjectBreakdown: (latestApprovedResult?.scores || [])
            .slice()
            .sort((a, b) => (a.subject?.name || '').localeCompare(b.subject?.name || ''))
            .map((score) => ({
              subject: score.subject?.name || 'Subject',
              ca: Number(score.ca || 0),
              exam: Number(score.exam || 0),
              total: Number(score.total || 0),
              grade: score.grade || 'F',
            })),
        },
        announcements: announcements.map((announcement) => ({
          id: announcement.id,
          title: announcement.title,
          message: announcement.message,
          priority: formatAnnouncementPriority(announcement.priority),
          publishedAt: announcement.publishedAt,
        })),
      },
    });
  } catch (err) { next(err); }
};

// @desc  Get teacher dashboard stats
// @route GET /api/portal/teacher/dashboard
// @access Private (teacher, admin)
exports.getTeacherDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const schoolId = req.user.schoolId;

    const [
      classAssignments,
      subjectAssignments,
      classTeacherClasses,
      announcements,
      school,
      timetableEntries,
    ] = await Promise.all([
      prisma.teacherClassAssignment.findMany({
        where: { teacherId: userId },
        include: {
          class: {
            include: {
              students: { where: { isActive: true }, select: { id: true } },
            },
          },
        },
      }),
      prisma.teacherSubjectAssignment.findMany({
        where: { teacherId: userId },
        include: { subject: true },
      }),
      prisma.class.findMany({
        where: { classTeacherId: userId, schoolId, isActive: true },
        include: {
          students: { where: { isActive: true }, select: { id: true } },
        },
      }),
      prisma.announcement.findMany({
        where: {
          schoolId,
          isPublished: true,
          audience: { in: ['ALL', 'STAFF'] },
        },
        orderBy: { publishedAt: 'desc' },
        take: 5,
      }),
      prisma.school.findUnique({
        where: { id: schoolId },
        select: { currentTerm: true, currentSessionId: true },
      }),
      prisma.timetableEntry.findMany({
        where: {
          schoolId,
          teacherId: userId,
          status: 'approved',
        },
        include: {
          subject: true,
          class: true,
        },
        orderBy: [
          { day: 'asc' },
          { time: 'asc' },
        ],
      }),
    ]);

    const assignedClassIds = Array.from(new Set([
      ...classAssignments.map((ca) => ca.classId),
      ...classTeacherClasses.map((cls) => cls.id),
    ]));

    // Pending results for teacher's classes
    const pendingResultRows = assignedClassIds.length > 0
      ? await prisma.result.findMany({
          where: { schoolId, isApproved: false, classId: { in: assignedClassIds } },
          select: {
            classId: true,
            reviewStatus: true,
            updatedAt: true,
            class: { select: { name: true } },
          },
        })
      : [];

    const pendingResultCount = pendingResultRows.length;

    const pendingByClass = Object.values(
      pendingResultRows.reduce((acc, row) => {
        if (!acc[row.classId]) {
          acc[row.classId] = {
            classId: row.classId,
            className: row.class?.name || 'Unassigned',
            total: 0,
            latestUpdate: row.updatedAt,
          };
        }
        acc[row.classId].total += 1;
        if (new Date(row.updatedAt) > new Date(acc[row.classId].latestUpdate)) {
          acc[row.classId].latestUpdate = row.updatedAt;
        }
        return acc;
      }, {})
    ).sort((a, b) => new Date(b.latestUpdate) - new Date(a.latestUpdate));

    // Today's attendance across assigned classes
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    let attendancePercent = null;
    if (assignedClassIds.length > 0) {
      const todayAttendance = await prisma.attendance.findMany({
        where: {
          schoolId,
          classId: { in: assignedClassIds },
          date: { gte: todayStart, lte: todayEnd },
        },
        include: {
          records: { select: { status: true } },
        },
      });

      const allRecords = todayAttendance.flatMap((a) => a.records);
      if (allRecords.length > 0) {
        const present = allRecords.filter((r) => r.status === 'PRESENT').length;
        attendancePercent = Math.round((present / allRecords.length) * 100);
      }
    }

    // Build assigned classes list for timetable
    const myClasses = [
      ...classAssignments.map((ca) => ({
        classId: ca.classId,
        name: ca.class.name,
        level: ca.class.level,
        studentCount: ca.class.students?.length || 0,
        assignmentType: 'subject',
      })),
      ...classTeacherClasses
        .filter((cls) => !classAssignments.some((ca) => ca.classId === cls.id))
        .map((cls) => ({
          classId: cls.id,
          name: cls.name,
          level: cls.level,
          studentCount: cls.students?.length || 0,
          assignmentType: 'class_teacher',
        })),
    ];

    const mySubjects = subjectAssignments.map((sa) => ({
      subjectId: sa.subjectId,
      name: sa.subject.name,
      code: sa.subject.code,
    }));

    const formattedAnnouncements = announcements.map((a) => ({
      id: a.id,
      title: a.title,
      message: a.message,
      priority: a.priority,
      audience: a.audience,
      publishedAt: a.publishedAt,
    }));

    const classTeacherOf = classTeacherClasses.map((cls) => ({
      classId: cls.id,
      name: cls.name,
      level: cls.level,
      studentCount: cls.students?.length || 0,
    }));

    res.status(200).json({
      success: true,
      data: {
        myClassesCount: myClasses.length,
        mySubjectsCount: mySubjects.length,
        pendingResultsCount: pendingResultCount,
        attendancePercent,
        myClasses,
        mySubjects,
        classTeacherOf,
        pendingResults: pendingByClass,
        announcements: formattedAnnouncements,
        currentTerm: toTermLabel(school?.currentTerm),
        schedule: timetableEntries.map((entry) => ({
          id: entry.id,
          day: entry.day,
          time: entry.time,
          subject: entry.subject?.name || 'Unknown Subject',
          teacher: req.user.firstName + ' ' + req.user.lastName,
          room: entry.room || entry.class?.name || 'No Room',
        })),
      },
    });
  } catch (err) {
    next(err);
  }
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

    await createAuditLog(req, 'UPDATE_SETTINGS', {
      schoolName: school.name,
      updatedFields: Object.keys(updatePayload),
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
    const existing = await prisma.class.findUnique({
      where: { schoolId_name: { schoolId, name: req.body.name } },
    });
    const cls = existing && !existing.isActive
      ? await prisma.class.update({
          where: { id: existing.id },
          data: { isActive: true, level: toClassLevelEnum(req.body.level) },
          include: { classTeacher: true },
        })
      : await prisma.class.create({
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
    const existing = await prisma.subject.findUnique({
      where: { schoolId_name: { schoolId, name: req.body.name } },
    });
    const subject = existing && !existing.isActive
      ? await prisma.subject.update({
          where: { id: existing.id },
          data: { isActive: true, code: req.body.code || existing.code || null },
        })
      : await prisma.subject.create({
          data: {
            schoolId,
            name: req.body.name,
            code: req.body.code || null,
          },
        });
    res.status(201).json({ success: true, data: serializeSubject(subject) });
  } catch (err) { next(err); }
};

// @desc  Create department
// @route POST /api/settings/departments
// @access Private (admin)
exports.createDepartment = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const existing = await prisma.department.findUnique({
      where: { schoolId_name: { schoolId, name: req.body.name } },
    });
    const department = existing && !existing.isActive
      ? await prisma.department.update({
          where: { id: existing.id },
          data: {
            isActive: true,
            category: req.body.category || existing.category || 'support',
            description: req.body.description ?? existing.description ?? '',
          },
        })
      : await prisma.department.create({
          data: {
            schoolId,
            name: req.body.name,
            category: req.body.category || 'support',
            description: req.body.description || '',
          },
        });
    res.status(201).json({ success: true, data: serializeDepartment(department), message: 'Department created' });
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

// @desc  Delete department
// @route DELETE /api/settings/departments/:id
// @access Private (admin)
exports.deleteDepartment = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    await prisma.department.updateMany({
      where: { id: req.params.id, schoolId },
      data: { isActive: false },
    });
    res.status(200).json({ success: true, message: 'Department removed' });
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

// @desc  Assign class teacher to a class
// @route PUT /api/settings/classes/:id/class-teacher
// @access Private (admin)
exports.assignClassTeacher = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const classId = req.params.id;
    const { teacherId } = req.body;

    const cls = await prisma.class.findFirst({
      where: { id: classId, schoolId, isActive: true },
    });
    if (!cls) return res.status(404).json({ success: false, error: 'Class not found' });

    // Allow clearing class teacher by passing null/empty
    if (teacherId) {
      const teacher = await prisma.user.findFirst({
        where: { id: teacherId, schoolId, role: { not: 'STUDENT' }, isActive: true },
        select: { id: true },
      });
      if (!teacher) return res.status(404).json({ success: false, error: 'Teacher not found' });
    }

    const updated = await prisma.class.update({
      where: { id: classId },
      data: { classTeacherId: teacherId || null },
      include: { classTeacher: true },
    });

    res.status(200).json({
      success: true,
      data: serializeClass(updated),
      message: teacherId ? 'Class teacher assigned successfully' : 'Class teacher removed',
    });
  } catch (err) { next(err); }
};

// @desc  Allocate subjects to class
// @route PUT /api/settings/classes/:classId/subjects
// @access Private (admin)
exports.allocateSubjectsToClass = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { classId } = req.params;
    const { subjectIds } = req.body;

    if (!Array.isArray(subjectIds)) {
      return res.status(400).json({ success: false, error: 'subjectIds must be an array' });
    }

    const cls = await prisma.class.findFirst({
      where: { id: classId, schoolId },
    });
    if (!cls) {
      return res.status(404).json({ success: false, error: 'Class not found' });
    }

    const uniqueSubjectIds = Array.from(new Set(subjectIds.filter(Boolean)));
    if (uniqueSubjectIds.length > 0) {
      await ensureSubjectIds(uniqueSubjectIds, schoolId);
    }

    await prisma.$transaction([
      prisma.classSubject.deleteMany({
        where: { classId },
      }),
      ...(uniqueSubjectIds.length > 0
        ? [
            prisma.classSubject.createMany({
              data: uniqueSubjectIds.map((subjectId) => ({
                classId,
                subjectId,
              })),
              skipDuplicates: true,
            }),
          ]
        : []),
    ]);

    const updatedClass = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        classTeacher: true,
        subjectAllocations: {
          include: { subject: true },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: serializeClass(updatedClass),
      message: 'Subjects allocated to class successfully',
    });
  } catch (err) { next(err); }
};

