const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createOrUpdateResult,
  approveResult,
  bulkApproveResults,
  requestResultRevision,
  getPendingResults,
  getStudentResults,
  getClassResults,
  generateReportCardPDF,
} = require('../controllers/resultController');

router.post('/', protect, authorize('admin', 'teacher'), createOrUpdateResult);
router.get('/pending', protect, authorize('admin'), getPendingResults);
router.put('/approve-bulk', protect, authorize('admin'), bulkApproveResults);
router.put('/:id/approve', protect, authorize('admin'), approveResult);
router.put('/:id/request-revision', protect, authorize('admin'), requestResultRevision);
router.get('/student/:studentId', protect, getStudentResults);
router.get('/class/:classId', protect, authorize('admin', 'teacher'), getClassResults);
router.get('/:id/report-card', protect, generateReportCardPDF);

module.exports = router;
