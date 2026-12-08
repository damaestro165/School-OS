const crypto = require('node:crypto');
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

const generateReceiptNumber = async (schoolId, client = prisma) => {
  const existingPayments = await client.payment.findMany({
    where: {
      schoolId,
      receiptNumber: { startsWith: 'RCP' },
    },
    select: { receiptNumber: true },
  });

  let maxNum = 0;
  for (const payment of existingPayments) {
    const numPart = parseInt(String(payment.receiptNumber || '').replace('RCP', ''), 10);
    if (Number.isFinite(numPart) && numPart > maxNum) {
      maxNum = numPart;
    }
  }

  return `RCP${String(maxNum + 1).padStart(6, '0')}`;
};

const generateTemporaryPassword = (prefixSeed = 'TMP') => {
  const cleanPrefix = String(prefixSeed || 'TMP')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase() || 'TMP';
  const randomToken = crypto.randomBytes(6).toString('base64url');
  return `${cleanPrefix}!${randomToken}`;
};

module.exports = { generateStudentId, generateReceiptNumber, generateTemporaryPassword };
