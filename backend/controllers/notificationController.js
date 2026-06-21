const prisma = require('../db/prisma');

exports.getNotifications = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const userId = req.user.id;

    const notifications = await prisma.notification.findMany({
      where: {
        schoolId,
        userId,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (err) {
    next(err);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const userId = req.user.id;
    const { id } = req.params;

    await prisma.notification.updateMany({
      where: {
        id,
        schoolId,
        userId,
      },
      data: {
        isRead: true,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
    });
  } catch (err) {
    next(err);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const userId = req.user.id;

    await prisma.notification.updateMany({
      where: {
        schoolId,
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (err) {
    next(err);
  }
};
