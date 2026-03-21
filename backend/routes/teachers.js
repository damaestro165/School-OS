const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const { getTeachers, getTeacherById, createTeacher, updateTeacher, deleteTeacher, uploadDocument, uploadTeacherPhoto } = require('../controllers/teacherController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.route('/')
  .get(protect, authorize('admin'), getTeachers)
  .post(protect, authorize('admin'), createTeacher);

router.post('/:id/photo', protect, authorize('admin'), upload.single('photo'), uploadTeacherPhoto);
router.post('/:id/documents', protect, authorize('admin'), upload.single('document'), uploadDocument);

router.route('/:id')
  .get(protect, authorize('admin'), getTeacherById)
  .put(protect, authorize('admin'), updateTeacher)
  .delete(protect, authorize('admin'), deleteTeacher);

module.exports = router;
