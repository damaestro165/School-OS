const express = require('express');
const router = express.Router();
const { protect, authorize, authorizeStudentRecordAccess } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { attendanceValidators } = require('../validators');
const { markAttendance, approveAttendance, getPendingAttendance, getClassAttendance, getStudentAttendance, getAttendanceSummary } = require('../controllers/attendanceController');

router.post('/', protect, authorize('teacher'), ...validate(attendanceValidators.mark), markAttendance);
router.get('/pending', protect, authorize('admin'), getPendingAttendance);
router.put('/:id/approve', protect, authorize('admin'), ...validate(attendanceValidators.attendanceParam), approveAttendance);
router.get('/summary', protect, authorize('admin', 'teacher'), getAttendanceSummary);
router.get('/class/:classId', protect, authorize('admin', 'teacher'), ...validate(attendanceValidators.classParam), getClassAttendance);
router.get('/student/:studentId', protect, authorizeStudentRecordAccess('studentId'), ...validate(attendanceValidators.studentParam), getStudentAttendance);

module.exports = router;
