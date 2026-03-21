const prisma = require('../db/prisma');
const { buckets, slugify, uploadBuffer } = require('../config/supabaseStorage');
const { generateStudentId } = require('../utils/generateIds');
const { parseStudentExcel, generateStudentTemplate } = require('../utils/excelParser');
const { ensureClassIds } = require('../utils/tenantValidation');
const { serializeStudent } = require('../utils/prismaAdapters');

const studentInclude = {
  class: {
    include: { classTeacher: true },
  },
  userAccount: true,
};

exports.getStudents = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { classId, status, search, page = 1, limit = 20 } = req.query;
    const parsedPage = parseInt(page, 10) || 1;
    const parsedLimit = parseInt(limit, 10) || 20;
    const skip = (parsedPage - 1) * parsedLimit;

    const where = {
      schoolId,
      ...(classId ? { classId } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { studentId: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        include: studentInclude,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        skip,
        take: parsedLimit,
      }),
      prisma.student.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: students.map(serializeStudent),
      pagination: { total, page: parsedPage, limit: parsedLimit, pages: Math.ceil(total / parsedLimit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudent = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const student = await prisma.student.findFirst({
      where: { id: req.params.id, schoolId },
      include: studentInclude,
    });
    if (!student) return res.status(404).json({ success: false, error: 'Student not found' });
    res.status(200).json({ success: true, data: serializeStudent(student) });
  } catch (err) { next(err); }
};

exports.createStudent = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    await ensureClassIds(req.body.class, schoolId);

    const student = await prisma.$transaction(async (tx) => {
      const created = await tx.student.create({
        data: {
          schoolId,
          studentId: await generateStudentId(schoolId),
          firstName: req.body.firstName,
          lastName: req.body.lastName,
          middleName: req.body.middleName || '',
          dateOfBirth: req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null,
          gender: String(req.body.gender).toLowerCase() === 'female' ? 'FEMALE' : 'MALE',
          classId: req.body.class,
          admissionDate: req.body.admissionDate ? new Date(req.body.admissionDate) : undefined,
          status: req.body.status || 'active',
          parentName: req.body.parentName || '',
          parentPhone: req.body.parentPhone || '',
          parentEmail: req.body.parentEmail || '',
          parentAddress: req.body.parentAddress || '',
          photo: req.body.photo || null,
        },
        include: studentInclude,
      });

      await tx.school.update({
        where: { id: schoolId },
        data: { totalStudents: { increment: 1 } },
      });

      return created;
    });

    res.status(201).json({ success: true, data: serializeStudent(student), message: 'Student created successfully' });
  } catch (err) { next(err); }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    if (req.body.class) {
      await ensureClassIds(req.body.class, schoolId);
    }

    const data = {
      ...(req.body.firstName !== undefined ? { firstName: req.body.firstName } : {}),
      ...(req.body.lastName !== undefined ? { lastName: req.body.lastName } : {}),
      ...(req.body.middleName !== undefined ? { middleName: req.body.middleName || '' } : {}),
      ...(req.body.dateOfBirth !== undefined ? { dateOfBirth: req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null } : {}),
      ...(req.body.gender !== undefined ? { gender: String(req.body.gender).toLowerCase() === 'female' ? 'FEMALE' : 'MALE' } : {}),
      ...(req.body.class !== undefined ? { classId: req.body.class } : {}),
      ...(req.body.admissionDate !== undefined ? { admissionDate: req.body.admissionDate ? new Date(req.body.admissionDate) : null } : {}),
      ...(req.body.status !== undefined ? { status: req.body.status } : {}),
      ...(req.body.parentName !== undefined ? { parentName: req.body.parentName || '' } : {}),
      ...(req.body.parentPhone !== undefined ? { parentPhone: req.body.parentPhone || '' } : {}),
      ...(req.body.parentEmail !== undefined ? { parentEmail: req.body.parentEmail || '' } : {}),
      ...(req.body.parentAddress !== undefined ? { parentAddress: req.body.parentAddress || '' } : {}),
      ...(req.body.photo !== undefined ? { photo: req.body.photo || null } : {}),
      ...(req.body.status !== undefined ? { isActive: req.body.status === 'active' } : {}),
    };

    const updated = await prisma.student.updateMany({
      where: { id: req.params.id, schoolId },
      data,
    });

    if (!updated.count) return res.status(404).json({ success: false, error: 'Student not found' });

    const student = await prisma.student.findFirst({
      where: { id: req.params.id, schoolId },
      include: studentInclude,
    });

    res.status(200).json({ success: true, data: serializeStudent(student), message: 'Student updated successfully' });
  } catch (err) { next(err); }
};

exports.uploadStudentPhoto = async (req, res, next) => {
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

    const student = await prisma.student.findFirst({
      where: { id: req.params.id, schoolId },
      include: studentInclude,
    });

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const extension = req.file.originalname?.includes('.')
      ? req.file.originalname.split('.').pop().toLowerCase()
      : 'jpg';

    const uploaded = await uploadBuffer({
      bucket: buckets.studentPhotos,
      objectPath: `schools/${schoolId}/students/${student.id}/profile-${Date.now()}.${slugify(extension) || 'jpg'}`,
      buffer: req.file.buffer,
      contentType: req.file.mimetype || 'image/jpeg',
      upsert: true,
    });

    const updated = await prisma.student.update({
      where: { id: student.id },
      data: { photo: uploaded.publicUrl },
      include: studentInclude,
    });

    res.status(200).json({
      success: true,
      data: serializeStudent(updated),
      message: 'Student photo uploaded successfully',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const student = await prisma.student.findFirst({
      where: { id: req.params.id, schoolId },
      select: { id: true },
    });

    if (!student) return res.status(404).json({ success: false, error: 'Student not found' });

    await prisma.$transaction(async (tx) => {
      await tx.student.delete({ where: { id: student.id } });
      await tx.school.update({
        where: { id: schoolId },
        data: { totalStudents: { decrement: 1 } },
      });
    });

    res.status(200).json({ success: true, message: 'Student deleted successfully' });
  } catch (err) { next(err); }
};

exports.bulkImport = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { classId } = req.body;

    if (!req.file) return res.status(400).json({ success: false, error: 'Please upload an Excel file' });
    if (!classId) return res.status(400).json({ success: false, error: 'Class ID is required' });

    const classExists = await prisma.class.findFirst({ where: { id: classId, schoolId } });
    if (!classExists) return res.status(404).json({ success: false, error: 'Class not found' });

    const rows = parseStudentExcel(req.file.buffer);
    if (!rows.length) return res.status(400).json({ success: false, error: 'No valid data found in Excel file' });

    const importedStudents = [];
    const errors = [];

    for (const row of rows) {
      try {
        if (!row.firstName || !row.lastName) {
          errors.push({ row, error: 'Missing first or last name' });
          continue;
        }

        const student = await prisma.student.create({
          data: {
            schoolId,
            classId,
            studentId: await generateStudentId(schoolId),
            firstName: row.firstName,
            lastName: row.lastName,
            middleName: row.middleName || '',
            gender: String(row.gender).toLowerCase() === 'female' ? 'FEMALE' : 'MALE',
            dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : null,
            parentName: row.parentName || '',
            parentPhone: row.parentPhone || '',
            parentEmail: row.parentEmail || '',
            parentAddress: row.parentAddress || '',
          },
        });
        importedStudents.push(student);
      } catch (error) {
        errors.push({ row, error: error.message });
      }
    }

    if (importedStudents.length > 0) {
      await prisma.school.update({
        where: { id: schoolId },
        data: { totalStudents: { increment: importedStudents.length } },
      });
    }

    res.status(200).json({
      success: true,
      message: `${importedStudents.length} students imported, ${errors.length} failed`,
      data: { imported: importedStudents.length, failed: errors.length, errors },
    });
  } catch (err) { next(err); }
};

exports.downloadBulkImportTemplate = async (req, res, next) => {
  try {
    const buffer = generateStudentTemplate();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="student-bulk-import-template.xlsx"');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
};
