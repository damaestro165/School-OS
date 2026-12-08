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
router.route('/fees').get(protect, getFees).post(protect, authorize('admin', 'accountant'), ...validate(feeValidators.createFee), createFee);
router.route('/fees/:id')
  .put(protect, authorize('admin', 'accountant'), ...validate(feeValidators.updateFee), updateFee)
  .delete(protect, authorize('admin', 'accountant'), deleteFee);

// Payments
router.route('/payments').get(protect, authorize('admin', 'accountant'), getPayments).post(protect, authorize('admin', 'accountant'), ...validate(feeValidators.recordPayment), recordPayment);
router.post('/payments/:id/reverse', protect, authorize('admin', 'accountant'), reversePayment);
router.get('/payments/outstanding', protect, authorize('admin', 'accountant'), getOutstandingFees);
router.get('/payments/student/:studentId', protect, authorize('admin', 'accountant', 'student'), authorizeStudentRecordAccess('studentId'), ...validate(feeValidators.paymentStudentParam), getStudentPayments);
router.get('/payments/student/:studentId/ledger', protect, authorize('admin', 'accountant', 'student'), authorizeStudentRecordAccess('studentId'), getStudentLedger);

module.exports = router;
