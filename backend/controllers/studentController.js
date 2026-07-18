const prisma = require('../db/prisma');
const { buckets, slugify, uploadBuffer } = require('../config/supabaseStorage');
const { generateStudentId } = require('../utils/generateIds');
const { parseStudentExcel, generateStudentTemplate } = require('../utils/excelParser');
const { ensureClassIds } = require('../utils/tenantValidation');
const { hashPassword, serializeStudent } = require('../utils/prismaAdapters');
const { createAuditLog } = require('../utils/auditLog');
const { createNotification } = require('../utils/notification');

const studentInclude = {
  class: {
    include: { classTeacher: true },
  },
  userAccount: true,
};

const buildStudentPortalEmail = (studentId, schoolSubdomain) =>
  `${String(studentId).toLowerCase()}@${String(schoolSubdomain || 'school').toLowerCase()}.students.schoolos.local`;

const generateTemporaryPassword = (studentId) => {
  const suffix = Math.random().toString(36).slice(-4).toUpperCase();
  return `${studentId}!${suffix}`;
};

const TEMP_PASSWORD_PERMISSION = 'must_change_password';

const withMustChangePassword = (permissions = []) => {
  const normalized = Array.isArray(permissions) ? permissions.filter(Boolean) : [];
  return normalized.includes(TEMP_PASSWORD_PERMISSION)
    ? normalized
    : [...normalized, TEMP_PASSWORD_PERMISSION];
};

const buildPortalAccessPayload = (student, temporaryPassword = null) => ({
  hasAccount: Boolean(student?.userAccountId || student?.userAccount),
  loginIdentifier: student?.studentId || null,
  temporaryPassword,
});

const createStudentPortalAccount = async (tx, { schoolId, schoolSubdomain, student, temporaryPassword }) => {
  const passwordHash = await hashPassword(temporaryPassword);
  const user = await tx.user.create({
    data: {
      schoolId,
      firstName: student.firstName,
      lastName: student.lastName,
      email: buildStudentPortalEmail(student.studentId, schoolSubdomain),
      phone: student.parentPhone || '',
      passwordHash,
      role: 'STUDENT',
      status: 'ACTIVE',
      isActive: student.isActive ?? true,
      permissions: withMustChangePassword(),
      emergencyContactName: student.parentName || '',
      emergencyContactRole: 'Parent / Guardian',
      emergencyContactPhone: student.parentPhone || '',
      studentRecordId: student.id,
    },
  });

  await tx.student.update({
    where: { id: student.id },
    data: { userAccountId: user.id },
  });

  return user;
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
    res.status(200).json({
      success: true,
      data: {
        ...serializeStudent(student),
        portalAccess: buildPortalAccessPayload(student),
      },
    });
  } catch (err) { next(err); }
};

exports.createStudent = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    await ensureClassIds(req.body.class, schoolId);
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: { subdomain: true },
    });

    const MAX_ID_ATTEMPTS = 5;
    let lastError = null;
    let result = null;

    const reqStatus = req.body.status || 'active';

    for (let attempt = 0; attempt < MAX_ID_ATTEMPTS && !result; attempt += 1) {
      try {
        result = await prisma.$transaction(async (tx) => {
          const studentId = await generateStudentId(schoolId, tx);
          const created = await tx.student.create({
            data: {
              schoolId,
              studentId,
              firstName: req.body.firstName,
              lastName: req.body.lastName,
              middleName: req.body.middleName || '',
              dateOfBirth: req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null,
              gender: String(req.body.gender).toLowerCase() === 'female' ? 'FEMALE' : 'MALE',
              classId: req.body.class,
              admissionDate: req.body.admissionDate ? new Date(req.body.admissionDate) : undefined,
              status: reqStatus,
              isActive: reqStatus === 'active', // Safely sync isActive on creation
              parentName: req.body.parentName || '',
              parentPhone: req.body.parentPhone || '',
              parentEmail: req.body.parentEmail || '',
              parentAddress: req.body.parentAddress || '',
              photo: req.body.photo || null,
            },
            include: studentInclude,
          });

          const generatedPassword = generateTemporaryPassword(studentId);
          await createStudentPortalAccount(tx, {
            schoolId,
            schoolSubdomain: school?.subdomain,
            student: created,
            temporaryPassword: generatedPassword,
          });

          await tx.school.update({
            where: { id: schoolId },
            data: { totalStudents: { increment: 1 } },
          });

          const hydratedStudent = await tx.student.findUnique({
            where: { id: created.id },
            include: studentInclude,
          });

          return { student: hydratedStudent, temporaryPassword: generatedPassword };
        });
      } catch (err) {
        lastError = err;
        const isStudentIdConflict =
          err.code === 'P2002' &&
          (Array.isArray(err.meta?.target)
            ? err.meta.target.includes('studentId')
            : String(err.meta?.target || '').includes('studentId'));

        if (!isStudentIdConflict) {
          throw err;
        }
      }
    }

    if (!result) {
      throw lastError || new Error('Unable to generate a unique student ID after multiple attempts');
    }

    const { student, temporaryPassword } = result;

    await createAuditLog(req, 'CREATE_STUDENT', {
      studentId: student.id,
      studentNo: student.studentId,
      name: `${student.firstName} ${student.lastName}`,
    });

    // Notify all admins in the school
    const admins = await prisma.user.findMany({
      where: { schoolId, role: 'ADMIN', isActive: true },
      select: { id: true },
    });
    const className = student.class?.name || 'Class';
    for (const admin of admins) {
      await createNotification(
        schoolId,
        admin.id,
        'New Student Enrolled',
        `${student.firstName} ${student.lastName} has been enrolled in ${className}.`
      );
    }

    res.status(201).json({
      success: true,
      data: {
        ...serializeStudent(student),
        portalAccess: buildPortalAccessPayload(student, temporaryPassword),
      },
      message: 'Student created successfully',
    });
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
      ...(req.body.status !== undefined ? { status: req.body.status, isActive: req.body.status === 'active' } : {}),
      ...(req.body.parentName !== undefined ? { parentName: req.body.parentName || '' } : {}),
      ...(req.body.parentPhone !== undefined ? { parentPhone: req.body.parentPhone || '' } : {}),
      ...(req.body.parentEmail !== undefined ? { parentEmail: req.body.parentEmail || '' } : {}),
      ...(req.body.parentAddress !== undefined ? { parentAddress: req.body.parentAddress || '' } : {}),
      ...(req.body.photo !== undefined ? { photo: req.body.photo || null } : {}),
    };

    // Use a transaction to safely handle both tables
    const student = await prisma.$transaction(async (tx) => {
      const studentToUpdate = await tx.student.findFirst({
        where: { id: req.params.id, schoolId },
      });

      if (!studentToUpdate) return null;

      const updatedStudent = await tx.student.update({
        where: { id: req.params.id },
        data,
        include: studentInclude,
      });

      if (updatedStudent.userAccountId) {
        await tx.user.update({
          where: { id: updatedStudent.userAccountId },
          data: {
            firstName: updatedStudent.firstName,
            lastName: updatedStudent.lastName,
            phone: updatedStudent.parentPhone || '',
            isActive: updatedStudent.isActive,
            status: updatedStudent.isActive ? 'ACTIVE' : 'TERMINATED',
          },
        });
      }

      return updatedStudent;
    });

    if (!student) return res.status(404).json({ success: false, error: 'Student not found' });

    await createAuditLog(req, 'UPDATE_STUDENT', {
      studentId: student.id,
      studentNo: student.studentId,
      name: `${student.firstName} ${student.lastName}`,
      changes: req.body,
    });

    res.status(200).json({
      success: true,
      data: {
        ...serializeStudent(student),
        portalAccess: buildPortalAccessPayload(student),
      },
      message: 'Student updated successfully',
    });
  } catch (err) { next(err); }
};

exports.resetStudentPortalAccess = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: { subdomain: true },
    });

    const existingStudent = await prisma.student.findFirst({
      where: { id: req.params.id, schoolId },
      include: studentInclude,
    });

    if (!existingStudent) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    if (!existingStudent.studentId) {
      return res.status(400).json({ success: false, error: 'Student ID is required before portal access can be created' });
    }

    const temporaryPassword = generateTemporaryPassword(existingStudent.studentId);
    const passwordHash = await hashPassword(temporaryPassword);

    const student = await prisma.$transaction(async (tx) => {
      const linkedUser = existingStudent.userAccountId
        ? await tx.user.findUnique({ where: { id: existingStudent.userAccountId } })
        : await tx.user.findFirst({ where: { studentRecordId: existingStudent.id } });
      let userId = linkedUser?.id || null;

      if (userId) {
        await tx.user.update({
          where: { id: userId },
          data: {
            firstName: existingStudent.firstName,
            lastName: existingStudent.lastName,
            phone: existingStudent.parentPhone || '',
            email: buildStudentPortalEmail(existingStudent.studentId, school?.subdomain),
            passwordHash,
            isActive: existingStudent.isActive,
            status: existingStudent.isActive ? 'ACTIVE' : 'TERMINATED',
            permissions: withMustChangePassword(linkedUser?.permissions),
            emergencyContactName: existingStudent.parentName || '',
            emergencyContactRole: 'Parent / Guardian',
            emergencyContactPhone: existingStudent.parentPhone || '',
            studentRecordId: existingStudent.id,
          },
        });
        if (!existingStudent.userAccountId) {
          await tx.student.update({
            where: { id: existingStudent.id },
            data: { userAccountId: userId },
          });
        }
      } else {
        const createdUser = await createStudentPortalAccount(tx, {
          schoolId,
          schoolSubdomain: school?.subdomain,
          student: existingStudent,
          temporaryPassword,
        });
        userId = createdUser.id;
      }

      return tx.student.findUnique({
        where: { id: existingStudent.id },
        include: studentInclude,
      });
    });

    res.status(200).json({
      success: true,
      data: {
        ...serializeStudent(student),
        portalAccess: buildPortalAccessPayload(student, temporaryPassword),
      },
      message: 'Student portal access is ready',
    });
  } catch (err) {
    next(err);
  }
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
      select: { id: true, userAccountId: true, firstName: true, lastName: true, studentId: true },
    });

    if (!student) return res.status(404).json({ success: false, error: 'Student not found' });

    await prisma.$transaction(async (tx) => {
      const linkedUser = student.userAccountId
        ? await tx.user.findUnique({ where: { id: student.userAccountId } })
        : await tx.user.findFirst({ where: { studentRecordId: student.id } });

      if (linkedUser?.id) {
        // 1. Break the circular reference on the student record
        await tx.student.update({
          where: { id: student.id },
          data: { userAccountId: null },
        });
        // 2. Safely delete the user account
        await tx.user.delete({ where: { id: linkedUser.id } });
      }
      
      // 3. Delete the student record
      await tx.student.delete({ where: { id: student.id } });
      
      await tx.school.update({
        where: { id: schoolId },
        data: { totalStudents: { decrement: 1 } },
      });
    });

    await createAuditLog(req, 'DELETE_STUDENT', {
      studentId: student.id,
      studentNo: student.studentId,
      name: `${student.firstName} ${student.lastName}`,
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

    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: { subdomain: true },
    });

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

        let student = null;
        let bulkAttempts = 0;
        let bulkLastError = null;

        while (!student && bulkAttempts < 5) {
          bulkAttempts += 1;
          try {
            student = await prisma.$transaction(async (tx) => {
              const studentId = await generateStudentId(schoolId, tx);

              const created = await tx.student.create({
                data: {
                  schoolId,
                  classId,
                  studentId,
                  firstName: row.firstName,
                  lastName: row.lastName,
                  middleName: row.middleName || '',
                  gender: String(row.gender).toLowerCase() === 'female' ? 'FEMALE' : 'MALE',
                  dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : null,
                  status: 'active',
                  isActive: true, // Explicitly safe defaults on creation
                  parentName: row.parentName || '',
                  parentPhone: row.parentPhone || '',
                  parentEmail: row.parentEmail || '',
                  parentAddress: row.parentAddress || '',
                },
                include: studentInclude,
              });

              const password = generateTemporaryPassword(studentId);

              await createStudentPortalAccount(tx, {
                schoolId,
                schoolSubdomain: school?.subdomain,
                student: created,
                temporaryPassword: password,
              });

              const hydratedStudent = await tx.student.findUnique({
                where: { id: created.id },
                include: studentInclude,
              });

              return hydratedStudent;
            });
          } catch (bulkErr) {
            bulkLastError = bulkErr;
            const isConflict =
              bulkErr.code === 'P2002' &&
              (Array.isArray(bulkErr.meta?.target)
                ? bulkErr.meta.target.includes('studentId')
                : String(bulkErr.meta?.target || '').includes('studentId'));
            if (!isConflict) throw bulkErr;
          }
        }

        if (!student) throw bulkLastError || new Error('Could not generate a unique student ID');
        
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
      await createAuditLog(req, 'BULK_IMPORT_STUDENTS', {
        imported: importedStudents.length,
        failed: errors.length,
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

exports.bulkTransfer = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { studentIds, classId, status } = req.body;

    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ success: false, error: 'No student IDs provided' });
    }

    if (!classId && !status) {
      return res.status(400).json({ success: false, error: 'Please provide a classId or status to update' });
    }

    const data = {
      ...(classId ? { classId } : {}),
      ...(status ? { status, isActive: status === 'active' } : {}),
    };

    if (classId) {
      await ensureClassIds(classId, schoolId);
    }

    // Run within transaction to keep Students & Users synchronized on deactivation
    const result = await prisma.$transaction(async (tx) => {
      const updateResult = await tx.student.updateMany({
        where: {
          id: { in: studentIds },
          schoolId,
        },
        data,
      });

      if (status) {
        const isActive = status === 'active';
        // Get all student records updated that have a userAccountId
        const updatedStudents = await tx.student.findMany({
          where: {
            id: { in: studentIds },
            schoolId,
            userAccountId: { not: null }
          },
          select: { userAccountId: true }
        });

        const userAccountIds = updatedStudents.map(s => s.userAccountId);

        if (userAccountIds.length > 0) {
          await tx.user.updateMany({
            where: { id: { in: userAccountIds } },
            data: {
              isActive,
              status: isActive ? 'ACTIVE' : 'TERMINATED'
            }
          });
        }
      }

      return updateResult;
    });

    await createAuditLog(req, classId ? 'BULK_CLASS_TRANSFER' : 'BULK_GRADUATION_STATUS', {
      count: result.count,
      studentIds,
      destinationClass: classId || null,
      status: status || null,
    });

    res.status(200).json({
      success: true,
      count: result.count,
      message: `${result.count} students updated successfully`,
    });
  } catch (err) {
    next(err);
  }
};

exports.exportStudents = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { classId, status, search } = req.query;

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

    const students = await prisma.student.findMany({
      where,
      include: { class: true },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });

    const headers = ['Student ID', 'First Name', 'Last Name', 'Middle Name', 'Gender', 'Class', 'Status', 'Parent Name', 'Parent Phone', 'Parent Email', 'Admission Date'];
    const rows = students.map(student => [
      student.studentId || '',
      student.firstName,
      student.lastName,
      student.middleName || '',
      student.gender,
      student.class?.name || '',
      student.status,
      student.parentName || '',
      student.parentPhone || '',
      student.parentEmail || '',
      student.admissionDate ? new Date(student.admissionDate).toISOString().slice(0, 10) : '',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=student_roster_${new Date().toISOString().slice(0, 10)}.csv`);
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
};