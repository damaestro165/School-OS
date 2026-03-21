const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
} = require('../controllers/announcementController');

router
  .route('/')
  .get(protect, authorize('admin', 'teacher', 'student'), getAnnouncements)
  .post(protect, authorize('admin'), createAnnouncement);

router.delete('/:id', protect, authorize('admin'), deleteAnnouncement);

module.exports = router;
