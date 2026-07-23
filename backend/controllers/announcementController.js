const prisma = require('../db/prisma');
const { createAuditLog } = require('../utils/auditLog');
const {
  serializeAnnouncement,
  toAnnouncementAudienceEnum,
  toAnnouncementPriorityEnum,
} = require('../utils/prismaAdapters');

exports.getAnnouncements = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { audience, limit } = req.query;
    const normalizedAudience = typeof audience === 'string' && audience.trim()
      ? audience.trim().toLowerCase()
      : null;

    let relevantTeacherIds = null;
    if (req.user.role === 'student') {
      const student = await prisma.student.findFirst({
        where: { userAccountId: req.user.id || req.user._id, schoolId },
        select: { classId: true, class: { select: { classTeacherId: true } } },
      });
      if (student) {
        const classTeacherId = student.class?.classTeacherId;
        const ttTeachers = await prisma.timetableEntry.findMany({
          where: { schoolId, classId: student.classId },
          select: { teacherId: true },
        });
        const caTeachers = await prisma.teacherClassAssignment.findMany({
          where: { classId: student.classId },
          select: { teacherId: true },
        });
        relevantTeacherIds = Array.from(new Set([
          classTeacherId,
          ...ttTeachers.map((t) => t.teacherId),
          ...caTeachers.map((t) => t.teacherId),
        ].filter(Boolean)));
      }
    }

    const announcements = await prisma.announcement.findMany({
      where: {
        schoolId,
        isPublished: true,
        ...(normalizedAudience
          ? {
              audience: {
                in: [
                  toAnnouncementAudienceEnum(normalizedAudience),
                  'ALL',
                ],
              },
            }
          : {}),
        ...(relevantTeacherIds !== null
          ? {
              OR: [
                { publishedBy: { role: 'ADMIN' } },
                { publishedById: { in: relevantTeacherIds } },
              ],
            }
          : {}),
      },
      include: {
        publishedBy: true,
      },
      orderBy: { publishedAt: 'desc' },
      take: limit ? parseInt(limit, 10) : 50,
    });

    res.status(200).json({ success: true, data: announcements.map(serializeAnnouncement) });
  } catch (err) {
    next(err);
  }
};

exports.createAnnouncement = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const announcement = await prisma.announcement.create({
      data: {
        schoolId,
        title: req.body.title,
        message: req.body.message,
        priority: toAnnouncementPriorityEnum(req.body.priority),
        audience: toAnnouncementAudienceEnum(req.body.audience),
        isPublished: typeof req.body.isPublished === 'boolean' ? req.body.isPublished : true,
        publishedAt: req.body.publishedAt ? new Date(req.body.publishedAt) : new Date(),
        publishedById: req.user.id || req.user._id,
      },
      include: {
        publishedBy: true,
      },
    });

    await createAuditLog(req, 'CREATE_ANNOUNCEMENT', {
      announcementId: announcement.id,
      title: announcement.title,
      audience: announcement.audience,
    });

    res.status(201).json({
      success: true,
      data: serializeAnnouncement(announcement),
      message: 'Announcement created successfully',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteAnnouncement = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const announcement = await prisma.announcement.findFirst({
      where: {
        id: req.params.id,
        schoolId,
        ...(req.user.role === 'teacher' ? { publishedById: req.user.id } : {}),
      },
      select: { id: true, title: true },
    });

    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Announcement not found' });
    }

    await prisma.announcement.delete({
      where: { id: announcement.id },
    });

    await createAuditLog(req, 'DELETE_ANNOUNCEMENT', {
      announcementId: announcement.id,
      title: announcement.title,
    });

    res.status(200).json({ success: true, message: 'Announcement deleted successfully' });
  } catch (err) {
    next(err);
  }
};
