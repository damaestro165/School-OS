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
  records: {
    include: {
      student: true,
    },
  },
};

exports.markAttendance = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { classId, session, term, date, records } = req.body;

    await ensureClassIds(classId, schoolId);
    await ensureSessionIds(session, schoolId);
    await ensureStudentIds((records || []).map((record) => record.student), schoolId);

    // Teachers can only mark attendance for classes they are the class teacher of
    if (req.user.role === 'teacher') {
      const cls = await prisma.class.findFirst({
        where: { id: classId, schoolId },
        select: { classTeacherId: true },
      });
      if (!cls || cls.classTeacherId !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: 'Only the assigned class teacher can mark attendance for this class',
        });
      }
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

    res.status(200).json({ success: true, data: serializeAttendance(attendance), message: 'Attendance marked successfully' });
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
