const prisma = require('../db/prisma');

const generateStudentId = async (schoolId) => {
  const lastStudent = await prisma.student.findFirst({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
    select: { studentId: true },
  });

  let nextNum = 1;
  if (lastStudent?.studentId) {
    const numPart = parseInt(lastStudent.studentId.replace('STU', ''), 10);
    nextNum = Number.isFinite(numPart) ? numPart + 1 : 1;
  }

  return `STU${String(nextNum).padStart(5, '0')}`;
};

const generateReceiptNumber = async (schoolId) => {
  const lastPayment = await prisma.payment.findFirst({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
    select: { receiptNumber: true },
  });

  let nextNum = 1;
  if (lastPayment?.receiptNumber) {
    const numPart = parseInt(lastPayment.receiptNumber.replace('RCP', ''), 10);
    nextNum = Number.isFinite(numPart) ? numPart + 1 : 1;
  }

  return `RCP${String(nextNum).padStart(6, '0')}`;
};

module.exports = { generateStudentId, generateReceiptNumber };
