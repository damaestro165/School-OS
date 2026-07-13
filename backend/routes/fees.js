const express = require('express');
const router = express.Router();
const { protect, authorize, authorizeStudentRecordAccess } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { feeValidators } = require('../validators');
const {
  getFees, createFee, updateFee, deleteFee,
  recordPayment, getStudentPayments, getOutstandingFees, getPayments,
  reversePayment, getStudentLedger,
} = require('../controllers/feeController');

// Fees
router.route('/fees').get(protect, getFees).post(protect, authorize('admin'), ...validate(feeValidators.createFee), createFee);
router.route('/fees/:id')
  .put(protect, authorize('admin'), ...validate(feeValidators.updateFee), updateFee)
  .delete(protect, authorize('admin'), deleteFee);

// Payments
router.route('/payments').get(protect, authorize('admin'), getPayments).post(protect, authorize('admin'), ...validate(feeValidators.recordPayment), recordPayment);
router.post('/payments/:id/reverse', protect, authorize('admin'), reversePayment);
router.get('/payments/outstanding', protect, authorize('admin'), getOutstandingFees);
router.get('/payments/student/:studentId', protect, authorizeStudentRecordAccess('studentId'), ...validate(feeValidators.paymentStudentParam), getStudentPayments);
router.get('/payments/student/:studentId/ledger', protect, authorizeStudentRecordAccess('studentId'), getStudentLedger);

module.exports = router;
