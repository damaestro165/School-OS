const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getPortalData, getStudentDashboardStats, getTeacherDashboardStats } = require('../controllers/portalController');
const { detectSchool } = require('../middleware/detectSchool');

router.get('/', detectSchool, getPortalData);
router.get('/student/dashboard', protect, authorize('student', 'admin'), getStudentDashboardStats);
router.get('/teacher/dashboard', protect, authorize('teacher', 'admin'), getTeacherDashboardStats);

module.exports = router;
