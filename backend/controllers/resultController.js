const prisma = require('../db/prisma');
const { generateReportCard } = require('../utils/pdfGenerator');
const { ensureClassIds, ensureSessionIds, ensureStudentIds, ensureSubjectIds } = require('../utils/tenantValidation');
const {
  calculateResultSummary,
  normalizeResultScores,
  serializeResult,
  serializeSchool,
  toResultReviewStatusEnum,
  toTermEnum,
} = require('../utils/prismaAdapters');

const { createNotification } = require('../utils/notification');
const { createAuditLog } = require('../utils/auditLog');

const resultInclude = {
  student: true,
  session: {
    include: { terms: true },
  },
  class: {
    include: { classTeacher: true },
  },
  scores: {
    include: {
      subject: true,
      enteredBy: true,
    },
  },
  approvedBy: true,
};

const teacherCanAccessClass = async (teacherId, schoolId, classId) => {
  const cls = await prisma.class.findFirst({
    where: {
      id: classId,
      schoolId,
      OR: [
        { classTeacherId: teacherId },
        { teacherAssignments: { some: { teacherId } } },
      ],
    },
    select: { id: true },
  });
  return Boolean(cls);
};

exports.createOrUpdateResult = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { student, session, term, classId, scores, comment } = req.body;

    await ensureStudentIds(student, schoolId);
    await ensureSessionIds(session, schoolId);
    await ensureClassIds(classId, schoolId);
    await ensureSubjectIds((scores || []).map((score) => score.subject), schoolId);

    if (req.user.role === 'teacher') {
      const canAccessClass = await teacherCanAccessClass(req.user.id, schoolId, classId);
      if (!canAccessClass) {
        return res.status(403).json({ success: false, error: 'You can only enter results for your assigned classes' });
      }

      const teacherSubjectIds = new Set(
        (await prisma.teacherSubjectAssignment.findMany({
          where: { teacherId: req.user.id },
          select: { subjectId: true },
        })).map((item) => item.subjectId)
      );
      const requestedSubjectIds = (scores || []).map((score) => score.subject);
      const hasUnauthorizedSubject = requestedSubjectIds.some((subjectId) => !teacherSubjectIds.has(subjectId));
      if (hasUnauthorizedSubject) {
        return res.status(403).json({ success: false, error: 'You can only enter scores for subjects assigned to you' });
      }
    }

    const normalizedScores = normalizeResultScores(scores, req.user.id);

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.result.findFirst({
        where: {
          schoolId,
          studentId: student,
          sessionId: session,
          term: toTermEnum(term),
        },
        include: { scores: true },
      });

      if (existing) {
        const mergedScores = [
          ...existing.scores.filter((score) => !normalizedScores.some((item) => item.subjectId === score.subjectId)),
          ...normalizedScores,
        ];
        const { totalScore, averageScore } = calculateResultSummary(mergedScores);
        await tx.result.update({
          where: { id: existing.id },
          data: {
            classId,
            totalScore,
            averageScore,
            comment: comment || '',
            isApproved: false,
            approvedById: null,
            reviewStatus: toResultReviewStatusEnum('pending'),
            reviewNote: '',
          },
        });
        await Promise.all(normalizedScores.map((score) =>
          tx.resultScore.upsert({
            where: { resultId_subjectId: { resultId: existing.id, subjectId: score.subjectId } },
            update: score,
            create: { resultId: existing.id, ...score },
          })
        ));
        return tx.result.findUnique({
          where: { id: existing.id },
          include: resultInclude,
        });
      }

      const { totalScore, averageScore } = calculateResultSummary(normalizedScores);
      return tx.result.create({
        data: {
          schoolId,
          studentId: student,
          sessionId: session,
          term: toTermEnum(term),
          classId,
          totalScore,
          averageScore,
          comment: comment || '',
          reviewStatus: toResultReviewStatusEnum('pending'),
          scores: {
            create: normalizedScores,
          },
        },
        include: resultInclude,
      });
    });

    // Notify admins if a teacher entered the results
    if (req.user.role === 'teacher') {
      const admins = await prisma.user.findMany({
        where: { schoolId, role: 'ADMIN', isActive: true },
        select: { id: true },
      });
      for (const admin of admins) {
        await createNotification(
          schoolId,
          admin.id,
          'Results Submitted',
          `Teacher ${req.user.firstName} ${req.user.lastName} submitted results for ${result.student.firstName} ${result.student.lastName} (${result.class.name}).`
        );
      }
    }

    res.status(200).json({ success: true, data: serializeResult(result), message: 'Results saved successfully' });
  } catch (err) { next(err); }
};

exports.approveResult = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const updated = await prisma.result.updateMany({
      where: { id: req.params.id, schoolId },
      data: {
        isApproved: true,
        approvedById: req.user.id,
        reviewStatus: toResultReviewStatusEnum('approved'),
      },
    });
    if (!updated.count) return res.status(404).json({ success: false, error: 'Result not found' });

    const result = await prisma.result.findFirst({
      where: { id: req.params.id, schoolId },
      include: resultInclude,
    });

    // Notify teacher(s) who entered the score
    const uniqueEnteredByIds = Array.from(new Set(result.scores.map(s => s.enteredById).filter(Boolean)));
    for (const teacherId of uniqueEnteredByIds) {
      await createNotification(
        schoolId,
        teacherId,
        'Results Approved',
        `Results for ${result.student.firstName} ${result.student.lastName} (${result.class.name}) have been approved.`
      );
    }

    // Notify the student user account if linked
    if (result.student?.userAccountId) {
      await createNotification(
        schoolId,
        result.student.userAccountId,
        'Results Released',
        `Your result card for ${result.term} has been approved and released.`
      );
    }

    await createAuditLog(req, 'APPROVE_RESULT', {
      resultId: result.id,
      studentId: result.studentId,
      studentName: `${result.student?.firstName || ''} ${result.student?.lastName || ''}`.trim(),
      className: result.class?.name || '',
    });

    res.status(200).json({ success: true, data: serializeResult(result), message: 'Result approved' });
  } catch (err) { next(err); }
};

exports.bulkApproveResults = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { resultIds = [] } = req.body;

    if (!Array.isArray(resultIds) || resultIds.length === 0) {
      return res.status(400).json({ success: false, error: 'Please provide at least one result ID' });
    }

    const response = await prisma.result.updateMany({
      where: { id: { in: resultIds }, schoolId },
      data: {
        isApproved: true,
        approvedById: req.user.id,
        reviewStatus: toResultReviewStatusEnum('approved'),
      },
    });

    // Notify teachers whose results were bulk-approved
    const approvedResults = await prisma.result.findMany({
      where: { id: { in: resultIds }, schoolId },
      include: { student: true, class: true, scores: { select: { enteredById: true } } },
    });
    const seenTeachers = new Set();
    for (const r of approvedResults) {
      for (const score of r.scores) {
        if (score.enteredById && !seenTeachers.has(score.enteredById)) {
          seenTeachers.add(score.enteredById);
          await createNotification(
            schoolId,
            score.enteredById,
            'Results Approved',
            `${response.count} result(s) you submitted have been approved.`
          );
        }
      }
    }

    await createAuditLog(req, 'APPROVE_RESULT', {
      count: response.count || 0,
      resultIds,
    });

    res.status(200).json({
      success: true,
      data: response,
      message: `${response.count || 0} result record(s) approved`,
    });
  } catch (err) { next(err); }
};

exports.requestResultRevision = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { reviewNote = '' } = req.body;

    const updated = await prisma.result.updateMany({
      where: { id: req.params.id, schoolId },
      data: {
        isApproved: false,
        approvedById: null,
        reviewStatus: toResultReviewStatusEnum('revision_requested'),
        reviewNote: reviewNote.trim(),
      },
    });

    if (!updated.count) return res.status(404).json({ success: false, error: 'Result not found' });

    const result = await prisma.result.findFirst({
      where: { id: req.params.id, schoolId },
      include: resultInclude,
    });

    // Notify teachers who entered scores for this result
    const uniqueTeacherIds = Array.from(new Set(result.scores.map(s => s.enteredById).filter(Boolean)));
    for (const teacherId of uniqueTeacherIds) {
      await createNotification(
        schoolId,
        teacherId,
        'Result Revision Requested',
        `Admin has requested a revision for ${result.student.firstName} ${result.student.lastName}'s result (${result.class.name}).${reviewNote ? ` Note: ${reviewNote}` : ''}`
      );
    }

    res.status(200).json({ success: true, data: serializeResult(result), message: 'Revision requested successfully' });
  } catch (err) { next(err); }
};

exports.getTeacherRevisionRequests = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const teacherId = req.user.id;

    const revisionRequests = await prisma.result.findMany({
      where: {
        schoolId,
        isApproved: false,
        reviewStatus: toResultReviewStatusEnum('revision_requested'),
        OR: [
          { scores: { some: { enteredById: teacherId } } },
          { class: { classTeacherId: teacherId } },
        ],
      },
      include: resultInclude,
      orderBy: { updatedAt: 'desc' },
      take: 10,
    });

    res.status(200).json({ success: true, data: revisionRequests.map(serializeResult) });
  } catch (err) { next(err); }
};

exports.getPendingResults = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term, classId } = req.query;

    const pendingResults = await prisma.result.findMany({
      where: {
        schoolId,
        isApproved: false,
        reviewStatus: { not: toResultReviewStatusEnum('approved') },
        ...(session ? { sessionId: session } : {}),
        ...(term ? { term: toTermEnum(term) } : {}),
        ...(classId ? { classId } : {}),
      },
      include: resultInclude,
      orderBy: { updatedAt: 'desc' },
    });

    res.status(200).json({ success: true, data: pendingResults.map(serializeResult) });
  } catch (err) { next(err); }
};

exports.getStudentResults = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term } = req.query;

    if (req.user.role === 'teacher') {
      const student = await prisma.student.findFirst({
        where: { id: req.params.studentId, schoolId },
        select: { classId: true },
      });
      if (!student) {
        return res.status(404).json({ success: false, error: 'Student not found' });
      }
      const canAccessClass = await teacherCanAccessClass(req.user.id, schoolId, student.classId);
      if (!canAccessClass) {
        return res.status(403).json({ success: false, error: 'You can only view results for your assigned classes' });
      }
    }

    const results = await prisma.result.findMany({
      where: {
        schoolId,
        studentId: req.params.studentId,
        ...(req.user.role === 'student' ? { isApproved: true } : {}),
        ...(session ? { sessionId: session } : {}),
        ...(term ? { term: toTermEnum(term) } : {}),
      },
      include: resultInclude,
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ success: true, data: results.map(serializeResult) });
  } catch (err) { next(err); }
};

exports.getClassResults = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term } = req.query;

    const results = await prisma.result.findMany({
      where: {
        schoolId,
        classId: req.params.classId,
        ...(session ? { sessionId: session } : {}),
        ...(term ? { term: toTermEnum(term) } : {}),
      },
      include: resultInclude,
      orderBy: { averageScore: 'desc' },
    });

    const ranked = results.map((result, index) => ({
      ...result,
      position: index + 1,
    }));

    await prisma.$transaction(
      ranked.map((result) =>
        prisma.result.update({
          where: { id: result.id },
          data: { position: result.position },
        })
      )
    );

    res.status(200).json({ success: true, data: ranked.map(serializeResult) });
  } catch (err) { next(err); }
};

exports.generateReportCardPDF = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const result = await prisma.result.findFirst({
      where: { id: req.params.id, schoolId },
      include: {
        ...resultInclude,
        school: {
          include: {
            currentSession: {
              include: { terms: true },
            },
          },
        },
      },
    });

    if (!result) return res.status(404).json({ success: false, error: 'Result not found' });
    if (req.user.role === 'student' && !result.isApproved) {
      return res.status(403).json({ success: false, error: 'This result has not been approved yet' });
    }

    const serializedResult = serializeResult(result);
    const school = serializeSchool(result.school);
    const pdfBuffer = await generateReportCard(serializedResult.student, serializedResult, school);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="report_card_${serializedResult.student.studentId}_${serializedResult.term.replace(/ /g, '_')}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) { next(err); }
};
