const prisma = require('../db/prisma');
const { buckets, slugify, uploadBuffer } = require('../config/supabaseStorage');
const { ensureClassIds, ensureSubjectIds } = require('../utils/tenantValidation');
const { hashPassword, serializeUser, toUserRoleEnum } = require('../utils/prismaAdapters');

const staffInclude = {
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
  teachingClasses: {
    include: { classTeacher: true },
  },
  employmentHistory: true,
  documents: true,
};

const generateTemporaryPassword = (seed = 'School') => {
  const suffix = Math.random().toString(36).slice(-4).toUpperCase();
  return `${String(seed).slice(0, 4)}!${suffix}9`;
};

const TEMP_PASSWORD_PERMISSION = 'must_change_password';

const withMustChangePassword = (permissions = []) => {
  const normalized = Array.isArray(permissions) ? permissions.filter(Boolean) : [];
  return normalized.includes(TEMP_PASSWORD_PERMISSION)
    ? normalized
    : [...normalized, TEMP_PASSWORD_PERMISSION];
};

const syncTeacherAssignments = async (tx, teacherId, subjects, assignedClasses, classTeacherClasses) => {
  if (Array.isArray(subjects)) {
    await tx.teacherSubjectAssignment.deleteMany({ where: { teacherId } });
    if (subjects.length > 0) {
      await tx.teacherSubjectAssignment.createMany({
        data: subjects.map((subjectId) => ({ teacherId, subjectId })),
        skipDuplicates: true,
      });
    }
  }

  if (Array.isArray(assignedClasses)) {
    await tx.teacherClassAssignment.deleteMany({ where: { teacherId } });
    if (assignedClasses.length > 0) {
      await tx.teacherClassAssignment.createMany({
        data: assignedClasses.map((classId) => ({ teacherId, classId })),
        skipDuplicates: true,
      });
    }
  }

  if (Array.isArray(classTeacherClasses)) {
    await tx.class.updateMany({
      where: { classTeacherId: teacherId },
      data: { classTeacherId: null },
    });
    if (classTeacherClasses.length > 0) {
      await tx.class.updateMany({
        where: { id: { in: classTeacherClasses } },
        data: { classTeacherId: teacherId },
      });
    }
  }
};

exports.getTeachers = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const teachers = await prisma.user.findMany({
      where: {
        schoolId,
        role: { not: 'STUDENT' },
      },
      include: staffInclude,
      orderBy: [{ role: 'asc' }, { lastName: 'asc' }],
    });
    res.status(200).json({ success: true, data: teachers.map(serializeUser) });
  } catch (err) { next(err); }
};

exports.getTeacherById = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const teacher = await prisma.user.findFirst({
      where: {
        id: req.params.id,
        schoolId,
        role: { not: 'STUDENT' },
      },
      include: staffInclude,
    });
    if (!teacher) return res.status(404).json({ success: false, error: 'Staff not found' });
    res.status(200).json({ success: true, data: serializeUser(teacher) });
  } catch (err) { next(err); }
};

exports.createTeacher = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const {
      firstName, lastName, email, phone, password, role,
      subjects, assignedClasses, classTeacherClasses, emergencyContact, employmentHistory, permissions,
      department, staffCategory,
    } = req.body;

    await ensureSubjectIds(subjects, schoolId);
    await ensureClassIds(assignedClasses, schoolId);
    await ensureClassIds(classTeacherClasses, schoolId);
    if (Array.isArray(classTeacherClasses) && classTeacherClasses.length > 1) {
      return res.status(400).json({ success: false, error: 'A staff member can be class teacher for only one class at a time' });
    }

    const existing = await prisma.user.findFirst({
      where: { schoolId, email: String(email).toLowerCase() },
      select: { id: true },
    });
    if (existing) return res.status(400).json({ success: false, error: 'Email already in use' });

    const isGeneratedPassword = !password;
    const temporaryPassword = password || generateTemporaryPassword(firstName || 'Staff');
    const hashedPassword = await hashPassword(temporaryPassword);

    const createdTeacher = await prisma.$transaction(async (tx) => {
      const teacher = await tx.user.create({
        data: {
          schoolId,
          firstName,
          lastName,
          email: String(email).toLowerCase(),
          phone: phone || '',
          department: department || (role === 'accountant' ? 'Bursary' : role === 'admin' ? 'Administration' : 'Teaching'),
          staffCategory: staffCategory || role || 'teacher',
          passwordHash: hashedPassword,
          role: toUserRoleEnum(role || 'teacher'),
          status: 'ACTIVE',
          isActive: true,
          permissions: isGeneratedPassword ? withMustChangePassword(permissions) : (permissions || []),
          emergencyContactName: emergencyContact?.name || '',
          emergencyContactRole: emergencyContact?.relationship || '',
          emergencyContactPhone: emergencyContact?.phone || '',
          employmentHistory: {
            create: Array.isArray(employmentHistory)
              ? employmentHistory.map((item) => ({
                  employer: item.employer || '',
                  jobRole: item.jobRole || '',
                  startDate: item.startDate ? new Date(item.startDate) : null,
                  endDate: item.endDate ? new Date(item.endDate) : null,
                }))
              : [],
          },
        },
        include: staffInclude,
      });

      await syncTeacherAssignments(tx, teacher.id, subjects || [], assignedClasses || [], classTeacherClasses || []);
      await tx.school.update({
        where: { id: schoolId },
        data: { totalTeachers: { increment: 1 } },
      });

      return tx.user.findUnique({
        where: { id: teacher.id },
        include: staffInclude,
      });
    });

    res.status(201).json({
      success: true,
      data: {
        ...serializeUser(createdTeacher),
        portalAccess: {
          loginIdentifier: String(email).toLowerCase(),
          temporaryPassword,
        },
      },
      message: 'Staff member created successfully',
    });
  } catch (err) { next(err); }
};

exports.updateTeacher = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { password, documents, ...updateData } = req.body;

    const existingTeacher = await prisma.user.findFirst({
      where: { id: req.params.id, schoolId, role: { not: 'STUDENT' } },
      select: { id: true, role: true },
    });
    if (!existingTeacher) return res.status(404).json({ success: false, error: 'Staff not found' });

    if (updateData.email) {
      const duplicate = await prisma.user.findFirst({
        where: {
          id: { not: req.params.id },
          schoolId,
          email: String(updateData.email).toLowerCase(),
        },
        select: { id: true },
      });
      if (duplicate) return res.status(400).json({ success: false, error: 'Email already in use in this school' });
      updateData.email = String(updateData.email).toLowerCase();
    }

    if (updateData.subjects) {
      await ensureSubjectIds(updateData.subjects, schoolId);
    }

    if (updateData.assignedClasses) {
      await ensureClassIds(updateData.assignedClasses, schoolId);
    }

    if (updateData.classTeacherClasses) {
      await ensureClassIds(updateData.classTeacherClasses, schoolId);
      if (updateData.classTeacherClasses.length > 1) {
        return res.status(400).json({ success: false, error: 'A staff member can be class teacher for only one class at a time' });
      }
    }

    const resolvedStatus = updateData.status || null;
    const userData = {
      ...(updateData.firstName !== undefined ? { firstName: updateData.firstName } : {}),
      ...(updateData.lastName !== undefined ? { lastName: updateData.lastName } : {}),
      ...(updateData.email !== undefined ? { email: updateData.email } : {}),
      ...(updateData.phone !== undefined ? { phone: updateData.phone || '' } : {}),
      ...(updateData.department !== undefined ? { department: updateData.department || 'Unassigned' } : {}),
      ...(updateData.staffCategory !== undefined ? { staffCategory: updateData.staffCategory || updateData.role || 'teacher' } : {}),
      ...(updateData.role !== undefined ? { role: toUserRoleEnum(updateData.role) } : {}),
      ...(updateData.permissions !== undefined ? { permissions: updateData.permissions || [] } : {}),
      ...(resolvedStatus ? { status: resolvedStatus === 'on_leave' ? 'ON_LEAVE' : resolvedStatus === 'terminated' ? 'TERMINATED' : 'ACTIVE' } : {}),
      ...(resolvedStatus ? { isActive: resolvedStatus !== 'terminated' } : {}),
      ...(updateData.emergencyContact !== undefined
        ? {
            emergencyContactName: updateData.emergencyContact?.name || '',
            emergencyContactRole: updateData.emergencyContact?.relationship || '',
            emergencyContactPhone: updateData.emergencyContact?.phone || '',
          }
        : {}),
    };

    const teacher = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: req.params.id },
        data: userData,
      });

      if (updateData.employmentHistory) {
        await tx.employmentHistoryEntry.deleteMany({ where: { userId: req.params.id } });
        if (updateData.employmentHistory.length > 0) {
          await tx.employmentHistoryEntry.createMany({
            data: updateData.employmentHistory.map((item) => ({
              userId: req.params.id,
              employer: item.employer || '',
              jobRole: item.jobRole || '',
              startDate: item.startDate ? new Date(item.startDate) : null,
              endDate: item.endDate ? new Date(item.endDate) : null,
            })),
          });
        }
      }

      if (updateData.subjects || updateData.assignedClasses || updateData.classTeacherClasses) {
        await syncTeacherAssignments(
          tx,
          req.params.id,
          updateData.subjects,
          updateData.assignedClasses,
          updateData.classTeacherClasses
        );
      }

      return tx.user.findUnique({
        where: { id: req.params.id },
        include: staffInclude,
      });
    });

    res.status(200).json({ success: true, data: serializeUser(teacher), message: 'Staff updated successfully' });
  } catch (err) { next(err); }
};

exports.deleteTeacher = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const teacher = await prisma.user.findFirst({
      where: { id: req.params.id, schoolId, role: { not: 'STUDENT' } },
      select: { id: true },
    });
    if (!teacher) return res.status(404).json({ success: false, error: 'Staff not found' });

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: teacher.id },
        data: { isActive: false, status: 'TERMINATED' },
      });
      await tx.school.update({
        where: { id: schoolId },
        data: { totalTeachers: { decrement: 1 } },
      });
    });

    res.status(200).json({ success: true, message: 'Staff deactivated successfully' });
  } catch (err) { next(err); }
};

exports.uploadDocument = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { title, docType } = req.body;

    if (!req.file) return res.status(400).json({ success: false, error: 'Please submit a valid file' });
    if (!req.file.buffer) {
      return res.status(400).json({
        success: false,
        error: 'Uploaded file buffer was not received. Restart the backend and try again.',
      });
    }

    const teacher = await prisma.user.findFirst({
      where: { id: req.params.id, schoolId, role: { not: 'STUDENT' } },
      select: { id: true },
    });
    if (!teacher) return res.status(404).json({ success: false, error: 'Staff not found' });

    const extension = req.file.originalname?.includes('.')
      ? req.file.originalname.split('.').pop().toLowerCase()
      : 'bin';
    const baseName = slugify(title || req.file.originalname || 'document') || 'document';
    const uploaded = await uploadBuffer({
      bucket: buckets.staffDocuments,
      objectPath: `schools/${schoolId}/staff/${teacher.id}/documents/${Date.now()}-${baseName}.${slugify(extension) || 'bin'}`,
      buffer: req.file.buffer,
      contentType: req.file.mimetype || 'application/octet-stream',
      upsert: true,
    });

    await prisma.userDocument.create({
      data: {
        userId: teacher.id,
        title: title || 'Untitled Document',
        docType: docType || 'other',
        fileUrl: uploaded.publicUrl,
        uploadedAt: new Date(),
      },
    });

    const updated = await prisma.user.findUnique({
      where: { id: teacher.id },
      include: staffInclude,
    });

    res.status(200).json({ success: true, data: serializeUser(updated), message: 'Document uploaded successfully' });
  } catch (err) { next(err); }
};

exports.uploadTeacherPhoto = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Please select an image to upload' });
    }

    if (!req.file.buffer) {
      return res.status(400).json({
        success: false,
        error: 'Uploaded photo buffer was not received. Restart the backend and try again.',
      });
    }

    if (!String(req.file.mimetype || '').startsWith('image/')) {
      return res.status(400).json({ success: false, error: 'Only image uploads are allowed for profile photos' });
    }

    const teacher = await prisma.user.findFirst({
      where: { id: req.params.id, schoolId, role: { not: 'STUDENT' } },
      select: { id: true },
    });
    if (!teacher) return res.status(404).json({ success: false, error: 'Staff not found' });

    const extension = req.file.originalname?.includes('.')
      ? req.file.originalname.split('.').pop().toLowerCase()
      : 'jpg';
    const uploaded = await uploadBuffer({
      bucket: buckets.schoolAssets,
      objectPath: `schools/${schoolId}/staff/${teacher.id}/avatar-${Date.now()}.${slugify(extension) || 'jpg'}`,
      buffer: req.file.buffer,
      contentType: req.file.mimetype || 'image/jpeg',
      upsert: true,
    });

    await prisma.user.update({
      where: { id: teacher.id },
      data: { avatar: uploaded.publicUrl },
    });

    const updated = await prisma.user.findUnique({
      where: { id: teacher.id },
      include: staffInclude,
    });

    res.status(200).json({
      success: true,
      data: serializeUser(updated),
      message: 'Staff profile photo uploaded successfully',
    });
  } catch (err) {
    next(err);
  }
};
