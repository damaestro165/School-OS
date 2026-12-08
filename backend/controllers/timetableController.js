const prisma = require('../db/prisma');
const { createNotification } = require('../utils/notification');
const { ensureClassIds, ensureSubjectIds } = require('../utils/tenantValidation');

const serializeTimetableEntry = (entry) => {
  if (!entry) return null;
  return {
    id: entry.id,
    schoolId: entry.schoolId,
    classId: entry.classId,
    day: entry.day,
    time: entry.time,
    subjectId: entry.subjectId,
    teacherId: entry.teacherId,
    room: entry.room,
    status: entry.status,
    subject: entry.subject ? { id: entry.subject.id, name: entry.subject.name, code: entry.subject.code } : null,
    teacher: entry.teacher ? { id: entry.teacher.id, firstName: entry.teacher.firstName, lastName: entry.teacher.lastName } : null,
    class: entry.class ? { id: entry.class.id, name: entry.class.name, level: entry.class.level } : null,
  };
};

const serializeTimetableSuggestion = (sug) => {
  if (!sug) return null;
  return {
    id: sug.id,
    schoolId: sug.schoolId,
    teacherId: sug.teacherId,
    suggestion: sug.suggestion,
    status: sug.status,
    createdAt: sug.createdAt,
    teacher: sug.teacher ? { id: sug.teacher.id, firstName: sug.teacher.firstName, lastName: sug.teacher.lastName } : null,
  };
};

exports.getTimetableEntries = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { classId, teacherId, status } = req.query;

    const entries = await prisma.timetableEntry.findMany({
      where: {
        schoolId,
        ...(classId ? { classId } : {}),
        ...(teacherId ? { teacherId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        subject: true,
        teacher: true,
        class: true,
      },
      orderBy: [
        { day: 'asc' },
        { time: 'asc' },
      ],
    });

    res.status(200).json({ success: true, data: entries.map(serializeTimetableEntry) });
  } catch (err) {
    next(err);
  }
};

exports.upsertTimetableEntry = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id, classId, day, time, subject, subjectId, teacherId, room, status } = req.body;

    if (!classId || !day || !time || !teacherId) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    let resolvedSubjectId = subjectId;
    if (!resolvedSubjectId && subject) {
      const dbSubject = await prisma.subject.findFirst({
        where: { schoolId, name: subject, isActive: true },
      });
      if (dbSubject) resolvedSubjectId = dbSubject.id;
    }

    if (!resolvedSubjectId) {
      return res.status(400).json({ success: false, error: 'Valid subject is required' });
    }

    await ensureClassIds(classId, schoolId);
    await ensureSubjectIds(resolvedSubjectId, schoolId);

    const teacher = await prisma.user.findFirst({
      where: { id: teacherId, schoolId, role: { not: 'STUDENT' }, isActive: true },
      select: { id: true },
    });
    if (!teacher) {
      return res.status(400).json({ success: false, error: 'Selected teacher does not belong to this school or is inactive' });
    }

    const conflict = await prisma.timetableEntry.findFirst({
      where: {
        schoolId,
        day,
        time,
        ...(id ? { id: { not: id } } : {}),
        OR: [{ classId }, { teacherId }],
      },
      select: { id: true, classId: true, teacherId: true },
    });
    if (conflict) {
      const reason = conflict.classId === classId
        ? 'This class already has an entry scheduled at that day and time'
        : 'This teacher is already scheduled for another class at that day and time';
      return res.status(409).json({ success: false, error: reason });
    }

    let entry;
    if (id) {
      const existing = await prisma.timetableEntry.findFirst({
        where: { id, schoolId },
        select: { id: true },
      });
      if (!existing) {
        return res.status(404).json({ success: false, error: 'Timetable entry not found' });
      }
      entry = await prisma.timetableEntry.update({
        where: { id: existing.id },
        data: {
          classId,
          day,
          time,
          subjectId: resolvedSubjectId,
          teacherId,
          room,
          status: status || 'draft',
        },
        include: { subject: true, teacher: true, class: true },
      });
    } else {
      entry = await prisma.timetableEntry.create({
        data: {
          schoolId,
          classId,
          day,
          time,
          subjectId: resolvedSubjectId,
          teacherId,
          room,
          status: status || 'draft',
        },
        include: { subject: true, teacher: true, class: true },
      });
    }

    res.status(id ? 200 : 201).json({ success: true, data: serializeTimetableEntry(entry) });
  } catch (err) {
    next(err);
  }
};

exports.deleteTimetableEntry = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    const entry = await prisma.timetableEntry.findFirst({
      where: { id, schoolId },
    });

    if (!entry) {
      return res.status(404).json({ success: false, error: 'Timetable entry not found' });
    }

    await prisma.timetableEntry.delete({
      where: { id: entry.id },
    });

    res.status(200).json({ success: true, message: 'Timetable entry removed successfully' });
  } catch (err) {
    next(err);
  }
};

exports.approveTimetable = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { classId } = req.body;

    if (!classId) {
      return res.status(400).json({ success: false, error: 'Class ID is required' });
    }

    await prisma.timetableEntry.updateMany({
      where: { schoolId, classId, status: 'draft' },
      data: { status: 'approved' },
    });

    res.status(200).json({ success: true, message: 'Timetable entries approved' });
  } catch (err) {
    next(err);
  }
};

exports.createTimetableSuggestion = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { suggestion } = req.body;

    if (!suggestion || !suggestion.trim()) {
      return res.status(400).json({ success: false, error: 'Suggestion message is required' });
    }

    const newSuggestion = await prisma.timetableSuggestion.create({
      data: {
        schoolId,
        teacherId: req.user.id,
        suggestion: suggestion.trim(),
        status: 'pending',
      },
      include: { teacher: true },
    });

    const teacherName = `${newSuggestion.teacher?.firstName || 'A teacher'} ${newSuggestion.teacher?.lastName || ''}`.trim();
    const admins = await prisma.user.findMany({
      where: {
        schoolId,
        role: 'ADMIN',
        isActive: true,
      },
      select: { id: true },
    });

    await Promise.all(admins.map((admin) => createNotification(
      schoolId,
      admin.id,
      'New timetable edit suggestion',
      `${teacherName} submitted a timetable edit suggestion.`
    )));

    res.status(201).json({ success: true, data: serializeTimetableSuggestion(newSuggestion) });
  } catch (err) {
    next(err);
  }
};

exports.getTimetableSuggestions = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { teacherId, status } = req.query;
    const isTeacher = req.user.role === 'teacher';

    const suggestions = await prisma.timetableSuggestion.findMany({
      where: {
        schoolId,
        ...(isTeacher ? { teacherId: req.user.id } : {}),
        ...(!isTeacher && teacherId ? { teacherId } : {}),
        ...(status ? { status } : {}),
      },
      include: { teacher: true },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ success: true, data: suggestions.map(serializeTimetableSuggestion) });
  } catch (err) {
    next(err);
  }
};

exports.updateTimetableSuggestionStatus = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'seen', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    const suggestion = await prisma.timetableSuggestion.findFirst({
      where: { id, schoolId },
    });

    if (!suggestion) {
      return res.status(404).json({ success: false, error: 'Suggestion not found' });
    }

    const updated = await prisma.timetableSuggestion.update({
      where: { id: suggestion.id },
      data: { status },
      include: { teacher: true },
    });

    if (status !== suggestion.status) {
      await createNotification(
        schoolId,
        updated.teacherId,
        'Timetable suggestion updated',
        `Your timetable edit suggestion was marked as ${status}.`
      );
    }

    res.status(200).json({ success: true, data: serializeTimetableSuggestion(updated) });
  } catch (err) {
    next(err);
  }
};
