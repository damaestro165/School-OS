const prisma = require('../db/prisma');

async function createNotification(schoolId, userId, title, message) {
  try {
    if (!schoolId || !userId) {
      console.warn('Skipping notification because schoolId or userId is missing', { title });
      return null;
    }

    return await prisma.notification.create({
      data: {
        schoolId,
        userId,
        title,
        message,
        isRead: false,
      },
    });
  } catch (err) {
    console.error('Failed to create notification', err);
    return null;
  }
}

module.exports = { createNotification };
