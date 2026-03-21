const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getSettings, getDashboardStats, updateSchoolProfile, createClass, createSubject, deleteClass, deleteSubject,
  createSession, updateSession, activateSession, verifyCustomDomain,
} = require('../controllers/portalController');

router.get('/', protect, authorize('admin'), getSettings);
router.get('/dashboard', protect, authorize('admin'), getDashboardStats);
router.put('/school', protect, authorize('admin'), updateSchoolProfile);
router.post('/school/verify-domain', protect, authorize('admin'), verifyCustomDomain);
router.post('/sessions', protect, authorize('admin'), createSession);
router.put('/sessions/:id', protect, authorize('admin'), updateSession);
router.put('/sessions/:id/activate', protect, authorize('admin'), activateSession);
router.post('/classes', protect, authorize('admin'), createClass);
router.delete('/classes/:id', protect, authorize('admin'), deleteClass);
router.post('/subjects', protect, authorize('admin'), createSubject);
router.delete('/subjects/:id', protect, authorize('admin'), deleteSubject);

module.exports = router;
