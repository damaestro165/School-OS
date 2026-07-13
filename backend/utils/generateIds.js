const prisma = require('../db/prisma');

const generateStudentId = async (schoolId) => {
  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { subdomain: true, currentSessionId: true },
  });

  const schoolPrefix = school?.subdomain ? school.subdomain.toUpperCase() : 'STU';

  let yearSuffix = new Date().getFullYear().toString().slice(-2);
  if (school?.currentSessionId) {
    const session = await prisma.session.findUnique({
      where: { id: school.currentSessionId },
      select: { name: true },
    });
    if (session?.name) {
      const match = session.name.match(/^(\d{4})/);
      if (match) {
        yearSuffix = match[1].slice(-2);
      }
    }
  }

  const prefix = `${schoolPrefix}${yearSuffix}`;

  const lastStudent = await prisma.student.findFirst({
    where: {
      schoolId,
      studentId: {
        startsWith: prefix,
      },
    },
    orderBy: { createdAt: 'desc' },
    select: { studentId: true },
  });

  let nextNum = 1;
  if (lastStudent?.studentId) {
    const seqPart = lastStudent.studentId.slice(-4);
    const numPart = parseInt(seqPart, 10);
    nextNum = Number.isFinite(numPart) ? numPart + 1 : 1;
  }

  return `${prefix}${String(nextNum).padStart(4, '0')}`;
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
