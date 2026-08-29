const express = require('express');
const router = express.Router();
const {
  createSubmission,
  getSubmissions,
  reviewSubmission,
} = require('../controllers/submissionController');
const { protect, authorize } = require('../middleware/auth');
const { submissionCreateValidator } = require('../middleware/validator');

router.post('/', submissionCreateValidator, createSubmission);
router.get('/', protect, authorize('admin', 'officer'), getSubmissions);
router.put('/:id/review', protect, authorize('admin', 'officer'), reviewSubmission);

module.exports = router;
