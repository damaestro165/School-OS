const prisma = require('../db/prisma');
const { generateReceiptNumber } = require('../utils/generateIds');
const { ensureClassIds, ensureSessionIds, ensureStudentIds } = require('../utils/tenantValidation');
const {
  serializeFee,
  serializePayment,
  toPaymentMethodEnum,
  toTermEnum,
  toTermLabel,
} = require('../utils/prismaAdapters');

const feeInclude = {
  class: {
    include: { classTeacher: true },
  },
  session: {
    include: { terms: true },
  },
};

const paymentInclude = {
  student: {
    include: {
      class: {
        include: { classTeacher: true },
      },
    },
  },
  session: {
    include: { terms: true },
  },
  recordedBy: true,
};

exports.getFees = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term } = req.query;
    const fees = await prisma.fee.findMany({
      where: {
        schoolId,
        ...(session ? { sessionId: session } : {}),
        ...(term ? { term: toTermEnum(term) } : {}),
      },
      include: feeInclude,
      orderBy: [{ createdAt: 'desc' }],
    });
    res.status(200).json({ success: true, data: fees.map(serializeFee) });
  } catch (err) { next(err); }
};

exports.createFee = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    await ensureSessionIds(req.body.session, schoolId);
    await ensureClassIds(req.body.class, schoolId);

    const fee = await prisma.fee.create({
      data: {
        schoolId,
        sessionId: req.body.session,
        classId: req.body.class,
        term: toTermEnum(req.body.term),
        amount: Number(req.body.amount || 0),
        description: req.body.description || 'School Fees',
      },
      include: feeInclude,
    });

    res.status(201).json({ success: true, data: serializeFee(fee), message: 'Fee created successfully' });
  } catch (err) { next(err); }
};

exports.updateFee = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    if (req.body.session) {
      await ensureSessionIds(req.body.session, schoolId);
    }
    if (req.body.class) {
      await ensureClassIds(req.body.class, schoolId);
    }

    const updateResult = await prisma.fee.updateMany({
      where: { id: req.params.id, schoolId },
      data: {
        ...(req.body.session !== undefined ? { sessionId: req.body.session } : {}),
        ...(req.body.class !== undefined ? { classId: req.body.class } : {}),
        ...(req.body.term !== undefined ? { term: toTermEnum(req.body.term) } : {}),
        ...(req.body.amount !== undefined ? { amount: Number(req.body.amount || 0) } : {}),
        ...(req.body.description !== undefined ? { description: req.body.description || 'School Fees' } : {}),
        ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
      },
    });

    if (!updateResult.count) return res.status(404).json({ success: false, error: 'Fee not found' });

    const fee = await prisma.fee.findFirst({
      where: { id: req.params.id, schoolId },
      include: feeInclude,
    });

    res.status(200).json({ success: true, data: serializeFee(fee) });
  } catch (err) { next(err); }
};

exports.recordPayment = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    await ensureStudentIds(req.body.student, schoolId);
    await ensureSessionIds(req.body.session, schoolId);

    const receiptNumber = await generateReceiptNumber(schoolId);
    const payment = await prisma.payment.create({
      data: {
        schoolId,
        studentId: req.body.student,
        sessionId: req.body.session,
        term: toTermEnum(req.body.term),
        amount: Number(req.body.amount || 0),
        paymentMethod: toPaymentMethodEnum(req.body.paymentMethod),
        paymentDate: req.body.paymentDate ? new Date(req.body.paymentDate) : new Date(),
        receiptNumber,
        recordedById: req.user.id,
        notes: req.body.notes || '',
      },
      include: paymentInclude,
    });

    res.status(201).json({ success: true, data: serializePayment(payment), message: 'Payment recorded successfully' });
  } catch (err) { next(err); }
};

exports.getStudentPayments = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const payments = await prisma.payment.findMany({
      where: { schoolId, studentId: req.params.studentId },
      include: paymentInclude,
      orderBy: { paymentDate: 'desc' },
    });
    res.status(200).json({ success: true, data: payments.map(serializePayment) });
  } catch (err) { next(err); }
};

exports.getOutstandingFees = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term, classId } = req.query;

    const fees = await prisma.fee.findMany({
      where: {
        schoolId,
        ...(session ? { sessionId: session } : {}),
        ...(term ? { term: toTermEnum(term) } : {}),
        ...(classId ? { classId } : {}),
        isActive: true,
      },
      include: {
        class: true,
      },
    });

    const groupedFees = Array.from(
      fees.reduce((acc, fee) => {
        const key = [fee.classId, fee.sessionId, fee.term].join(':');
        const current = acc.get(key) || { ...fee, amount: 0 };
        current.amount = Number(current.amount || 0) + Number(fee.amount || 0);
        acc.set(key, current);
        return acc;
      }, new Map()).values()
    );

    const report = [];
    for (const fee of groupedFees) {
      const students = await prisma.student.findMany({
        where: { schoolId, classId: fee.classId, status: 'active', isActive: true },
        select: { id: true, firstName: true, lastName: true, studentId: true },
      });

      for (const student of students) {
        const payments = await prisma.payment.findMany({
          where: {
            schoolId,
            studentId: student.id,
            sessionId: fee.sessionId,
            term: fee.term,
          },
          select: { amount: true },
        });

        const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
        const outstanding = Number(fee.amount || 0) - totalPaid;

        if (outstanding > 0) {
          report.push({
            student: {
              _id: student.id,
              firstName: student.firstName,
              lastName: student.lastName,
              studentId: student.studentId,
            },
            class: fee.class.name,
            feeAmount: Number(fee.amount || 0),
            totalPaid,
            outstanding,
          });
        }
      }
    }
    res.status(200).json({ success: true, data: report });
  } catch (err) { next(err); }
};

exports.getPayments = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { session, term, page = 1, limit = 20 } = req.query;
    const parsedPage = parseInt(page, 10) || 1;
    const parsedLimit = parseInt(limit, 10) || 20;
    const skip = (parsedPage - 1) * parsedLimit;

    const where = {
      schoolId,
      ...(session ? { sessionId: session } : {}),
      ...(term ? { term: toTermEnum(term) } : {}),
    };

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: paymentInclude,
        orderBy: { paymentDate: 'desc' },
        skip,
        take: parsedLimit,
      }),
      prisma.payment.count({ where }),
    ]);
    res.status(200).json({
      success: true,
      data: payments.map(serializePayment),
      pagination: { total, page: parsedPage, limit: parsedLimit },
    });
  } catch (err) { next(err); }
};
