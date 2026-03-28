const express = require('express');
const router = express.Router();
const { login, getMe, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { authValidators } = require('../validators');

router.post('/login', ...validate(authValidators.login), login);
router.get('/me', protect, getMe);
router.put('/change-password', protect, ...validate(authValidators.changePassword), changePassword);

module.exports = router;
