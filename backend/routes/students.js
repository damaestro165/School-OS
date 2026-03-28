const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { studentValidators } = require('../validators');
const {
  getStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  bulkImport,
  downloadBulkImportTemplate,
  uploadStudentPhoto,
} = require('../controllers/studentController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.route('/')
  .get(protect, authorize('admin', 'teacher'), getStudents)
  .post(protect, authorize('admin'), ...validate(studentValidators.create), createStudent);

router.post('/bulk-import', protect, authorize('admin'), upload.single('file'), ...validate(studentValidators.bulkImport), bulkImport);
router.get('/bulk-import/template', protect, authorize('admin'), downloadBulkImportTemplate);
router.post('/:id/photo', protect, authorize('admin'), upload.single('photo'), ...validate(studentValidators.studentParam), uploadStudentPhoto);

router.route('/:id')
  .get(protect, authorize('admin', 'teacher'), ...validate(studentValidators.studentParam), getStudent)
  .put(protect, authorize('admin'), ...validate(studentValidators.update), updateStudent)
  .delete(protect, authorize('admin'), ...validate(studentValidators.studentParam), deleteStudent);

module.exports = router;
