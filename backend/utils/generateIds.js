const prisma = require('../db/prisma');

/**
 * Generate the next sequential student ID for a school.
 * @param {string} schoolId
 * @param {import('@prisma/client').PrismaClient | import('@prisma/client').Prisma.TransactionClient} client
 *   Optional Prisma client/transaction to run the reads against. Defaults to the global client.
 */
const generateStudentId = async (schoolId, client = prisma) => {
  const school = await client.school.findUnique({
    where: { id: schoolId },
    select: { subdomain: true, currentSessionId: true },
  });

  const schoolPrefix = school?.subdomain ? school.subdomain.toUpperCase() : 'STU';

  let yearSuffix = new Date().getFullYear().toString().slice(-2);
  if (school?.currentSessionId) {
    const session = await client.session.findUnique({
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

  // Pull all studentIds with this prefix and derive the max numeric suffix.
  // (More robust than orderBy createdAt: createdAt order can drift from
  // sequence order after bulk imports, deletions, or out-of-order inserts.)
  const existingStudents = await client.student.findMany({
    where: {
      schoolId,
      studentId: {
        startsWith: prefix,
      },
    },
    select: { studentId: true },
  });

  let maxNum = 0;
  for (const item of existingStudents) {
    const seqPart = item.studentId?.slice(-4);
    const numPart = parseInt(seqPart, 10);
    if (Number.isFinite(numPart) && numPart > maxNum) {
      maxNum = numPart;
    }
  }

  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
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