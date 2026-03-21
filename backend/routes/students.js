const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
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
  .post(protect, authorize('admin'), createStudent);

router.post('/bulk-import', protect, authorize('admin'), upload.single('file'), bulkImport);
router.get('/bulk-import/template', protect, authorize('admin'), downloadBulkImportTemplate);
router.post('/:id/photo', protect, authorize('admin'), upload.single('photo'), uploadStudentPhoto);

router.route('/:id')
  .get(protect, authorize('admin', 'teacher'), getStudent)
  .put(protect, authorize('admin'), updateStudent)
  .delete(protect, authorize('admin'), deleteStudent);

module.exports = router;
