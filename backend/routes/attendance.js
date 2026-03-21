const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { markAttendance, getClassAttendance, getStudentAttendance } = require('../controllers/attendanceController');

router.post('/', protect, authorize('admin', 'teacher'), markAttendance);
router.get('/class/:classId', protect, getClassAttendance);
router.get('/student/:studentId', protect, getStudentAttendance);

module.exports = router;
