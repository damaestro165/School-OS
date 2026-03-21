const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getPortalData, getStudentDashboardStats } = require('../controllers/portalController');
const { detectSchool } = require('../middleware/detectSchool');

router.get('/', detectSchool, getPortalData);
router.get('/student/dashboard', protect, authorize('student', 'admin'), getStudentDashboardStats);

module.exports = router;
