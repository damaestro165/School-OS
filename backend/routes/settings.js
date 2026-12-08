const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { settingsValidators } = require('../validators');
const {
  getSettings, getDashboardStats, updateSchoolProfile, createClass, createSubject, createDepartment, deleteClass, deleteSubject, deleteDepartment,
  createSession, updateSession, activateSession, verifyCustomDomain, assignClassTeacher, allocateSubjectsToClass,
} = require('../controllers/portalController');
const { getAuditLogs } = require('../controllers/auditController');

router.get('/', protect, authorize('admin', 'teacher', 'accountant'), getSettings);
router.get('/audit-logs', protect, authorize('admin'), getAuditLogs);
router.get('/dashboard', protect, authorize('admin'), getDashboardStats);
router.put('/school', protect, authorize('admin'), ...validate(settingsValidators.updateSchool), updateSchoolProfile);
router.post('/school/verify-domain', protect, authorize('admin'), verifyCustomDomain);
router.post('/sessions', protect, authorize('admin'), ...validate(settingsValidators.createSession), createSession);
router.put('/sessions/:id', protect, authorize('admin'), ...validate(settingsValidators.updateSession), updateSession);
router.put('/sessions/:id/activate', protect, authorize('admin'), ...validate(settingsValidators.activateSession), activateSession);
router.post('/classes', protect, authorize('admin'), ...validate(settingsValidators.createClass), createClass);
router.put('/classes/:id/class-teacher', protect, authorize('admin'), assignClassTeacher);
router.put('/classes/:classId/subjects', protect, authorize('admin'), allocateSubjectsToClass);
router.delete('/classes/:id', protect, authorize('admin'), ...validate([settingsValidators.idParam('id', 'Class ID')]), deleteClass);
router.post('/subjects', protect, authorize('admin'), ...validate(settingsValidators.createSubject), createSubject);
router.delete('/subjects/:id', protect, authorize('admin'), ...validate([settingsValidators.idParam('id', 'Subject ID')]), deleteSubject);
router.post('/departments', protect, authorize('admin'), ...validate(settingsValidators.createDepartment), createDepartment);
router.delete('/departments/:id', protect, authorize('admin'), ...validate([settingsValidators.idParam('id', 'Department ID')]), deleteDepartment);

module.exports = router;
