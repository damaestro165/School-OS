const prisma = require('../db/prisma');

async function createAuditLog(req, action, details) {
  try {
    const schoolId = req.user?.schoolId;
    const userId = req.user?.id;
    if (!schoolId || !userId) {
      console.warn('Skipping audit log because schoolId or userId is missing', { action });
      return null;
    }

    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    const detailsString = typeof details === 'object' ? JSON.stringify(details) : String(details || '');

    return await prisma.auditLog.create({
      data: {
        schoolId,
        userId,
        action,
        details: detailsString,
        ipAddress,
      },
    });
  } catch (err) {
    console.error('Failed to create audit log', err);
    return null;
  }
}

module.exports = { createAuditLog };
