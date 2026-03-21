const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getFees, createFee, updateFee,
  recordPayment, getStudentPayments, getOutstandingFees, getPayments,
} = require('../controllers/feeController');

// Fees
router.route('/fees').get(protect, getFees).post(protect, authorize('admin'), createFee);
router.route('/fees/:id').put(protect, authorize('admin'), updateFee);

// Payments
router.route('/payments').get(protect, authorize('admin'), getPayments).post(protect, authorize('admin'), recordPayment);
router.get('/payments/outstanding', protect, authorize('admin'), getOutstandingFees);
router.get('/payments/student/:studentId', protect, getStudentPayments);

module.exports = router;
