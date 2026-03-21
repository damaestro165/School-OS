const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const { checkSubdomain, registerSchool, updateBranding, configureAcademic } = require('../controllers/setupController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/check/:subdomain', checkSubdomain);
router.post('/register', registerSchool);
router.put('/branding', protect, authorize('admin'), upload.single('logo'), updateBranding);
router.put('/academic', protect, authorize('admin'), configureAcademic);

module.exports = router;
