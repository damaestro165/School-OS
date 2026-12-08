const express = require('express');
const router = express.Router();
const { protect, authorize, authorizeResultAccess, authorizeStudentRecordAccess } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { resultValidators } = require('../validators');
const {
  createOrUpdateResult,
  approveResult,
  bulkApproveResults,
  requestResultRevision,
  getTeacherRevisionRequests,
  getPendingResults,
  getStudentResults,
  getClassResults,
  generateReportCardPDF,
} = require('../controllers/resultController');

router.post('/', protect, authorize('admin', 'teacher'), ...validate(resultValidators.createOrUpdate), createOrUpdateResult);
router.get('/pending', protect, authorize('admin'), getPendingResults);
router.get('/revision-requests', protect, authorize('teacher'), getTeacherRevisionRequests);
router.put('/approve-bulk', protect, authorize('admin'), ...validate(resultValidators.bulkApprove), bulkApproveResults);
router.put('/:id/approve', protect, authorize('admin'), ...validate(resultValidators.resultParam), approveResult);
router.put('/:id/request-revision', protect, authorize('admin'), ...validate(resultValidators.requestRevision), requestResultRevision);
router.get('/student/:studentId', protect, authorize('admin', 'teacher', 'student'), authorizeStudentRecordAccess('studentId'), ...validate(resultValidators.studentParam), getStudentResults);
router.get('/class/:classId', protect, authorize('admin', 'teacher'), ...validate(resultValidators.classParam), getClassResults);
router.get('/:id/report-card', protect, authorizeResultAccess('id'), ...validate(resultValidators.resultParam), generateReportCardPDF);

module.exports = router;
