const prisma = require('../db/prisma');
const { ensureClassIds, ensureSessionIds, ensureStudentIds } = require('../utils/tenantValidation');
const { serializeAttendance, toTermEnum } = require('../utils/prismaAdapters');

const attendanceInclude = {
  class: {
    include: { classTeacher: true },
  },
  session: {
    include: { terms: true },
  },
  markedBy: true,
  approvedBy: true,
  records: {
    include: {
      student: true,
    },
  },
};

exports.markAttendance = async (req, res, next) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ success: false, error: 'Admins can only approve attendance submissions' });
    }

    const schoolId = req.user.schoolId;
    const { classId, session, term, date, records } = req.body;

    await ensureClassIds(classId, schoolId);
    await ensureSessionIds(session, schoolId);
    await ensureStudentIds((records || []).map((record) => record.student), schoolId);

    const cls = await prisma.class.findFirst({
      where: { id: classId, schoolId },
      select: { classTeacherId: true },
    });
    if (!cls || cls.classTeacherId !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Only the assigned class teacher can submit attendance for this class',
      });
    }

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    const attendance = await prisma.$transaction(async (tx) => {
      const existing = await tx.attendance.findFirst({
        where: {
          schoolId,
          classId,
          date: attendanceDate,
        },
        select: { id: true },
      });

      if (existing) {
        await tx.attendanceRecord.deleteMany({ where: { attendanceId: existing.id } });
        await tx.attendance.update({
          where: { id: existing.id },
          data: {
            sessionId: session,
            term: toTermEnum(term),
            markedById: req.user.id,
            isApproved: false,
            approvedById: null,
            reviewStatus: 'pending',
            reviewNote: '',
          },
        });
        await tx.attendanceRecord.createMany({
          data: (records || []).map((record) => ({
            attendanceId: existing.id,
            studentId: record.student,
            status: record.status === 'absent' ? 'ABSENT' : 'PRESENT',
          })),
        });
        return tx.attendance.findUnique({
          where: { id: existing.id },
          include: attendanceInclude,
        });
      }

      return tx.attendance.create({
        data: {
          schoolId,
          classId,
          sessionId: session,
          term: toTermEnum(term),
          date: attendanceDate,
          markedById: req.user.id,
          isApproved: false,
          reviewStatus: 'pending',
          reviewNote: '',
          records: {
            create: (records || []).map((record) => ({
              studentId: record.student,
              status: record.status === 'absent' ? 'ABSENT' : 'PRESENT',
            })),
          },
        },
        include: attendanceInclude,
      });
    });

    res.status(200).json({ success: true, data: serializeAttendance(attendance), message: 'Attendance submitted for approval' });
  } catch (err) { next(err); }
};

exports.approveAttendance = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const updated = await prisma.attendance.updateMany({
      where: { id: req.params.id, schoolId },
      data: {
        isApproved: true,
        approvedById: req.user.id,
        reviewStatus: 'approved',
        reviewNote: '',
      },
    });

    if (!updated.count) return res.status(404).json({ success: false, error: 'Attendance submission not found' });

    const attendance = await prisma.attendance.findFirst({
      where: { id: req.params.id, schoolId },
      include: attendanceInclude,
    });

    res.status(200).json({ success: true, data: serializeAttendance(attendance), message: 'Attendance approved' });
  } catch (err) { next(err); }
};

exports.getPendingAttendance = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term, classId } = req.query;

    const records = await prisma.attendance.findMany({
      where: {
        schoolId,
        isApproved: false,
        reviewStatus: 'pending',
        ...(session ? { sessionId: session } : {}),
        ...(term ? { term: toTermEnum(term) } : {}),
        ...(classId ? { classId } : {}),
      },
      include: attendanceInclude,
      orderBy: { updatedAt: 'desc' },
    });

    res.status(200).json({ success: true, data: records.map(serializeAttendance) });
  } catch (err) { next(err); }
};

exports.getClassAttendance = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term, startDate, endDate } = req.query;

    const records = await prisma.attendance.findMany({
      where: {
        schoolId,
        classId: req.params.classId,
        ...(req.user.role === 'admin' ? { isApproved: true } : {}),
        ...(session ? { sessionId: session } : {}),
        ...(term ? { term: toTermEnum(term) } : {}),
        ...((startDate || endDate)
          ? {
              date: {
                ...(startDate ? { gte: new Date(startDate) } : {}),
                ...(endDate ? { lte: new Date(endDate) } : {}),
              },
            }
          : {}),
      },
      include: attendanceInclude,
      orderBy: { date: 'desc' },
    });

    res.status(200).json({ success: true, data: records.map(serializeAttendance) });
  } catch (err) { next(err); }
};

exports.getStudentAttendance = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term } = req.query;

    const allRecords = await prisma.attendance.findMany({
      where: {
        schoolId,
        isApproved: true,
        ...(session ? { sessionId: session } : {}),
        ...(term ? { term: toTermEnum(term) } : {}),
        records: {
          some: {
            studentId: req.params.studentId,
          },
        },
      },
      include: attendanceInclude,
      orderBy: { date: 'desc' },
    });

    const studentRecords = allRecords
      .map((attendance) => {
        const record = attendance.records.find((item) => item.studentId === req.params.studentId);
        return {
          date: attendance.date,
          status: record ? (record.status === 'PRESENT' ? 'present' : 'absent') : null,
        };
      })
      .filter((record) => record.status);

    const totalDays = studentRecords.length;
    const presentDays = studentRecords.filter((record) => record.status === 'present').length;
    const attendanceRate = totalDays > 0 ? parseFloat(((presentDays / totalDays) * 100).toFixed(1)) : 0;

    res.status(200).json({
      success: true,
      data: { records: studentRecords, totalDays, presentDays, absentDays: totalDays - presentDays, attendanceRate },
    });
  } catch (err) { next(err); }
};

exports.getAttendanceSummary = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term, classId } = req.query;

    const where = {
      schoolId,
      isApproved: true,
      ...(session ? { sessionId: session } : {}),
      ...(term ? { term: toTermEnum(term) } : {}),
      ...(classId ? { classId } : {}),
    };

    if (req.user.role === 'teacher') {
      where.class = { classTeacherId: req.user.id };
    }

    const rows = await prisma.attendance.findMany({
      where,
      include: {
        class: { include: { classTeacher: true } },
        records: { select: { status: true } },
      },
      orderBy: { date: 'desc' },
    });

    const byClass = Object.values(rows.reduce((acc, row) => {
      const key = row.classId;
      if (!acc[key]) {
        acc[key] = {
          classId: key,
          className: row.class?.name || 'Unassigned Class',
          daysMarked: 0,
          present: 0,
          absent: 0,
          lastMarkedAt: row.date,
        };
      }
      acc[key].daysMarked += 1;
      acc[key].present += row.records.filter((record) => record.status === 'PRESENT').length;
      acc[key].absent += row.records.filter((record) => record.status === 'ABSENT').length;
      if (new Date(row.date) > new Date(acc[key].lastMarkedAt)) acc[key].lastMarkedAt = row.date;
      return acc;
    }, {})).map((item) => ({
      ...item,
      total: item.present + item.absent,
      attendanceRate: item.present + item.absent > 0 ? Math.round((item.present / (item.present + item.absent)) * 100) : 0,
    }));

    const present = byClass.reduce((sum, item) => sum + item.present, 0);
    const absent = byClass.reduce((sum, item) => sum + item.absent, 0);

    res.status(200).json({
      success: true,
      data: {
        present,
        absent,
        total: present + absent,
        averageAttendance: present + absent > 0 ? Math.round((present / (present + absent)) * 100) : 0,
        classes: byClass,
      },
    });
  } catch (err) { next(err); }
};
