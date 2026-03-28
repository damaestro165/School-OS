const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { teacherValidators } = require('../validators');
const { getTeachers, getTeacherById, createTeacher, updateTeacher, deleteTeacher, uploadDocument, uploadTeacherPhoto } = require('../controllers/teacherController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.route('/')
  .get(protect, authorize('admin'), getTeachers)
  .post(protect, authorize('admin'), ...validate(teacherValidators.create), createTeacher);

router.post('/:id/photo', protect, authorize('admin'), upload.single('photo'), ...validate(teacherValidators.teacherParam), uploadTeacherPhoto);
router.post('/:id/documents', protect, authorize('admin'), upload.single('document'), ...validate(teacherValidators.uploadDocument), uploadDocument);

router.route('/:id')
  .get(protect, authorize('admin'), ...validate(teacherValidators.teacherParam), getTeacherById)
  .put(protect, authorize('admin'), ...validate(teacherValidators.update), updateTeacher)
  .delete(protect, authorize('admin'), ...validate(teacherValidators.teacherParam), deleteTeacher);

module.exports = router;
