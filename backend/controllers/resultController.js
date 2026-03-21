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

exports.createOrUpdateResult = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { student, session, term, classId, scores, comment } = req.body;

    await ensureStudentIds(student, schoolId);
    await ensureSessionIds(session, schoolId);
    await ensureClassIds(classId, schoolId);
    await ensureSubjectIds((scores || []).map((score) => score.subject), schoolId);

    const normalizedScores = normalizeResultScores(scores, req.user.id);
    const { totalScore, averageScore } = calculateResultSummary(normalizedScores);

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.result.findFirst({
        where: {
          schoolId,
          studentId: student,
          sessionId: session,
          term: toTermEnum(term),
        },
        select: { id: true },
      });

      if (existing) {
        await tx.resultScore.deleteMany({ where: { resultId: existing.id } });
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
        await tx.resultScore.createMany({
          data: normalizedScores.map((score) => ({
            resultId: existing.id,
            ...score,
          })),
        });
        return tx.result.findUnique({
          where: { id: existing.id },
          include: resultInclude,
        });
      }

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

    res.status(200).json({ success: true, data: serializeResult(result), message: 'Revision requested successfully' });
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

    const results = await prisma.result.findMany({
      where: {
        schoolId,
        studentId: req.params.studentId,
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

    const serializedResult = serializeResult(result);
    const school = serializeSchool(result.school);
    const pdfBuffer = await generateReportCard(serializedResult.student, serializedResult, school);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="report_card_${serializedResult.student.studentId}_${serializedResult.term.replace(/ /g, '_')}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) { next(err); }
};
