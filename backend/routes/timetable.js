const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getTimetableEntries,
  upsertTimetableEntry,
  deleteTimetableEntry,
  approveTimetable,
  createTimetableSuggestion,
  getTimetableSuggestions,
  updateTimetableSuggestionStatus,
} = require('../controllers/timetableController');

router
  .route('/')
  .get(protect, getTimetableEntries)
  .post(protect, authorize('admin'), upsertTimetableEntry);

router
  .route('/approve')
  .post(protect, authorize('admin'), approveTimetable);

router
  .route('/suggest')
  .post(protect, authorize('teacher'), createTimetableSuggestion);

router
  .route('/suggestions')
  .get(protect, authorize('admin', 'teacher'), getTimetableSuggestions);

router
  .route('/suggestions/:id')
  .put(protect, authorize('admin'), updateTimetableSuggestionStatus);

router
  .route('/:id')
  .delete(protect, authorize('admin'), deleteTimetableEntry);

module.exports = router;
