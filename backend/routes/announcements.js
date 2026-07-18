const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { announcementValidators } = require('../validators');
const {
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
} = require('../controllers/announcementController');

router
  .route('/')
  .get(protect, authorize('admin', 'teacher', 'student'), getAnnouncements)
  .post(protect, authorize('admin', 'teacher'), ...validate(announcementValidators.create), createAnnouncement);

router.delete('/:id', protect, authorize('admin', 'teacher'), ...validate(announcementValidators.idParam), deleteAnnouncement);

module.exports = router;
