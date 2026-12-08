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
const { createAuditLog } = require('../utils/auditLog');
const { createNotification } = require('../utils/notification');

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
  reversedBy: true,
};

const normalizeFeeItems = (items, fallbackDescription = 'School Fees', fallbackAmount = 0) => {
  const normalizedItems = Array.isArray(items)
    ? items
        .map((item) => ({
          name: String(item?.name || '').trim(),
          amount: Number(item?.amount || 0),
        }))
        .filter((item) => item.name && item.amount > 0)
    : [];

  if (normalizedItems.length) {
    return {
      items: normalizedItems,
      amount: normalizedItems.reduce((sum, item) => sum + item.amount, 0),
      description: normalizedItems.map((item) => item.name).join(', '),
    };
  }

  return {
    items: [],
    amount: Number(fallbackAmount || 0),
    description: fallbackDescription || 'School Fees',
  };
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
    const feeBreakdown = normalizeFeeItems(req.body.items, req.body.description, req.body.amount);
    const termEnum = toTermEnum(req.body.term);

    const fee = await prisma.fee.upsert({
      where: {
        schoolId_sessionId_term_classId: {
          schoolId,
          sessionId: req.body.session,
          term: termEnum,
          classId: req.body.class,
        },
      },
      update: {
        amount: feeBreakdown.amount,
        description: feeBreakdown.description,
        items: feeBreakdown.items,
        isActive: true,
      },
      create: {
        schoolId,
        sessionId: req.body.session,
        classId: req.body.class,
        term: termEnum,
        amount: feeBreakdown.amount,
        description: feeBreakdown.description,
        items: feeBreakdown.items,
      },
      include: feeInclude,
    });

    res.status(201).json({ success: true, data: serializeFee(fee), message: 'Fee saved successfully' });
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
        ...(req.body.items !== undefined
          ? normalizeFeeItems(req.body.items, req.body.description, req.body.amount)
          : {
              ...(req.body.amount !== undefined ? { amount: Number(req.body.amount || 0) } : {}),
              ...(req.body.description !== undefined ? { description: req.body.description || 'School Fees' } : {}),
            }),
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

exports.deleteFee = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    const fee = await prisma.fee.findFirst({
      where: { id, schoolId },
      include: { class: { select: { name: true } } },
    });

    if (!fee) return res.status(404).json({ success: false, error: 'Fee structure not found' });

    // Block deletion if any payments exist for this fee's session/term/class
    const paymentCount = await prisma.payment.count({
      where: {
        schoolId,
        sessionId: fee.sessionId,
        term: fee.term,
        student: { classId: fee.classId },
      },
    });

    if (paymentCount > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete this fee structure because ${paymentCount} payment(s) have already been recorded against it.`,
      });
    }

    await prisma.fee.delete({ where: { id } });

    await createAuditLog(req, 'DELETE_FEE', {
      feeId: id,
      class: fee.class?.name,
      amount: fee.amount,
      term: fee.term,
    });

    res.status(200).json({ success: true, message: 'Fee structure deleted successfully' });
  } catch (err) { next(err); }
};

exports.recordPayment = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { sessionId, term, student: studentId, paymentMethod, paymentDate, notes } = req.body;
    await ensureStudentIds(studentId, schoolId);
    await ensureSessionIds(sessionId || req.body.session, schoolId);
    const resolvedSessionId = sessionId || req.body.session;

    let payment = null;
    let lastReceiptErr = null;
    for (let attempt = 0; attempt < 5 && !payment; attempt += 1) {
      try {
        payment = await prisma.$transaction(async (tx) => {
          const receiptNumber = await generateReceiptNumber(schoolId, tx);
          return tx.payment.create({
            data: {
              schoolId,
              studentId,
              sessionId: resolvedSessionId,
              term: toTermEnum(req.body.term),
              amount: Number(req.body.amount || 0),
              paymentMethod: toPaymentMethodEnum(paymentMethod),
              paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
              receiptNumber,
              recordedById: req.user.id,
              notes: notes || '',
            },
            include: paymentInclude,
          });
        });
      } catch (err) {
        lastReceiptErr = err;
        const isReceiptConflict =
          err.code === 'P2002' &&
          (Array.isArray(err.meta?.target)
            ? err.meta.target.includes('receiptNumber')
            : String(err.meta?.target || '').includes('receiptNumber'));
        if (!isReceiptConflict) throw err;
      }
    }

    if (!payment) {
      throw lastReceiptErr || new Error('Unable to allocate unique receipt number');
    }

    // Notify all admins in the school
    const admins = await prisma.user.findMany({
      where: { schoolId, role: 'ADMIN', isActive: true },
      select: { id: true },
    });
    for (const admin of admins) {
      await createNotification(
        schoolId,
        admin.id,
        'Payment Recorded',
        `Payment of $${payment.amount} has been recorded for ${payment.student.firstName} ${payment.student.lastName}.`
      );
    }

    // Notify the student user account if linked
    if (payment.student?.userAccountId) {
      await createNotification(
        schoolId,
        payment.student.userAccountId,
        'Payment Receipt',
        `Your payment of $${payment.amount} has been recorded (Receipt No: ${payment.receiptNumber || 'N/A'}).`
      );
    }

    await createAuditLog(req, 'RECORD_PAYMENT', {
      paymentId: payment.id,
      receiptNumber: payment.receiptNumber,
      studentId: payment.studentId,
      studentName: `${payment.student?.firstName || ''} ${payment.student?.lastName || ''}`.trim(),
      amount: Number(payment.amount),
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

    const classIds = Array.from(new Set(groupedFees.map((fee) => fee.classId)));
    const sessionIds = Array.from(new Set(groupedFees.map((fee) => fee.sessionId)));
    const terms = Array.from(new Set(groupedFees.map((fee) => fee.term)));

    const [activeStudents, paymentSums] = classIds.length
      ? await Promise.all([
          prisma.student.findMany({
            where: { schoolId, classId: { in: classIds }, status: 'active', isActive: true },
            select: { id: true, classId: true, firstName: true, lastName: true, studentId: true },
          }),
          prisma.payment.groupBy({
            by: ['studentId', 'sessionId', 'term'],
            where: {
              schoolId,
              status: 'success',
              sessionId: { in: sessionIds },
              term: { in: terms },
              student: { classId: { in: classIds }, status: 'active', isActive: true },
            },
            _sum: { amount: true },
          }),
        ])
      : [[], []];

    const studentsByClass = new Map();
    for (const student of activeStudents) {
      const list = studentsByClass.get(student.classId) || [];
      list.push(student);
      studentsByClass.set(student.classId, list);
    }

    const paidMap = new Map();
    for (const row of paymentSums) {
      paidMap.set(`${row.studentId}:${row.sessionId}:${row.term}`, Number(row._sum?.amount || 0));
    }

    const report = [];
    for (const fee of groupedFees) {
      const students = studentsByClass.get(fee.classId) || [];
      for (const student of students) {
        const totalPaid = paidMap.get(`${student.id}:${fee.sessionId}:${fee.term}`) || 0;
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
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 500);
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

exports.reversePayment = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'Reversal reason is required' });
    }

    const payment = await prisma.payment.findFirst({
      where: { id, schoolId, status: 'success' },
      include: { student: true },
    });

    if (!payment) {
      return res.status(404).json({ success: false, error: 'Active payment record not found' });
    }

    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'reversed',
        reversedAt: new Date(),
        reversedById: req.user.id,
        reversalReason: reason.trim(),
      },
      include: paymentInclude,
    });

    await createAuditLog(req, 'REVERSE_PAYMENT', {
      paymentId: payment.id,
      receiptNumber: payment.receiptNumber,
      studentId: payment.studentId,
      studentName: `${payment.student?.firstName} ${payment.student?.lastName}`,
      amount: Number(payment.amount),
      reason: reason.trim(),
    });

    res.status(200).json({
      success: true,
      data: serializePayment(updatedPayment),
      message: 'Payment reversed successfully',
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudentLedger = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { studentId } = req.params;

    const student = await prisma.student.findFirst({
      where: { id: studentId, schoolId },
      include: { class: true },
    });

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    // Get all fees for this class (and active sessions)
    const fees = await prisma.fee.findMany({
      where: {
        schoolId,
        classId: student.classId,
        isActive: true,
      },
      include: {
        session: true,
      },
      orderBy: [{ session: { startDate: 'asc' } }, { term: 'asc' }],
    });

    // Get all payments (both success and reversed) for this student
    const payments = await prisma.payment.findMany({
      where: {
        schoolId,
        studentId: student.id,
      },
      include: {
        session: true,
        recordedBy: true,
        reversedBy: true,
      },
      orderBy: { paymentDate: 'asc' },
    });

    const ledger = [];

    // Add debits for fees
    fees.forEach(fee => {
      ledger.push({
        type: 'debit',
        date: fee.createdAt,
        description: `${fee.description} - ${fee.session?.name} (${toTermLabel(fee.term)})`,
        amount: Number(fee.amount),
        reference: fee.id,
      });
    });

    // Add credits for payments (and debits if reversed)
    payments.forEach(payment => {
      const termLabel = toTermLabel(payment.term);
      ledger.push({
        type: 'credit',
        date: payment.paymentDate,
        description: `Payment Received (Receipt: ${payment.receiptNumber || 'N/A'}) - ${payment.session?.name} (${termLabel})`,
        amount: Number(payment.amount),
        reference: payment.id,
        status: payment.status,
      });

      if (payment.status === 'reversed') {
        ledger.push({
          type: 'debit',
          date: payment.reversedAt || payment.paymentDate,
          description: `Payment Reversed (Receipt: ${payment.receiptNumber || 'N/A'}) - Reason: ${payment.reversalReason || 'N/A'}`,
          amount: Number(payment.amount),
          reference: payment.id,
          status: 'reversal',
        });
      }
    });

    // Sort ledger chronologically
    ledger.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Compute running balance
    let balance = 0;
    const ledgerWithBalance = ledger.map(entry => {
      if (entry.type === 'debit') {
        balance += entry.amount;
      } else if (entry.type === 'credit' && entry.status !== 'reversed') {
        balance -= entry.amount;
      }
      return {
        ...entry,
        runningBalance: balance,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        student: {
          id: student.id,
          firstName: student.firstName,
          lastName: student.lastName,
          studentId: student.studentId,
          class: student.class?.name || '',
        },
        ledger: ledgerWithBalance,
        summary: {
          totalBilled: fees.reduce((sum, f) => sum + Number(f.amount), 0),
          totalPaid: payments.filter(p => p.status === 'success').reduce((sum, p) => sum + Number(p.amount), 0),
          currentBalance: balance,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};