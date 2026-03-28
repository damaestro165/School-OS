const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { setupValidators } = require('../validators');
const { checkSubdomain, registerSchool, updateBranding, configureAcademic } = require('../controllers/setupController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/check/:subdomain', ...validate(setupValidators.checkSubdomain), checkSubdomain);
router.post('/register', ...validate(setupValidators.registerSchool), registerSchool);
router.put('/branding', protect, authorize('admin'), upload.single('logo'), ...validate(setupValidators.updateBranding), updateBranding);
router.put('/academic', protect, authorize('admin'), ...validate(setupValidators.configureAcademic), configureAcademic);

module.exports = router;
