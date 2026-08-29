const Submission = require('../models/Submission');
const DirectoryItem = require('../models/DirectoryItem');
const { APIError } = require('../middleware/errorHandler');
const logger = require('../config/logger');

// @desc    Submit a new government website suggestion
// @route   POST /api/v1/submissions
// @access  Public
exports.createSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.create(req.body);

    logger.info(`New site submission received: "${submission.title}" from ${submission.applicantEmail}`);

    res.status(201).json({
      success: true,
      message: 'Thank you! Your website suggestion has been submitted for official verification.',
      data: submission,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all website suggestions
// @route   GET /api/v1/submissions
// @access  Private (Admin, Officer)
exports.getSubmissions = async (req, res, next) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;

    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await Submission.countDocuments(query);
    const submissions = await Submission.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('reviewedBy', 'name email');

    res.status(200).json({
      success: true,
      count: submissions.length,
      total,
      data: submissions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Review submission (Approve / Reject)
// @route   PUT /api/v1/submissions/:id/review
// @access  Private (Admin, Officer)
exports.reviewSubmission = async (req, res, next) => {
  try {
    const { status, adminNotes, publishDirectly = false } = req.body;

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return next(new APIError('Status must be approved, rejected, or pending', 400));
    }

    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return next(new APIError('Submission not found', 404));
    }

    submission.status = status;
    submission.adminNotes = adminNotes || submission.adminNotes;
    submission.reviewedBy = req.user.id;
    await submission.save();

    // If approved and publishDirectly is true, create directory item
    let createdItem = null;
    if (status === 'approved' && publishDirectly) {
      createdItem = await DirectoryItem.create({
        title: submission.title,
        url: submission.url,
        category: submission.category,
        district: submission.district || 'All Jharkhand',
        description: submission.description,
        isVerified: true,
        createdBy: req.user.id,
      });
    }

    res.status(200).json({
      success: true,
      message: `Submission marked as ${status}`,
      data: submission,
      directoryItem: createdItem,
    });
  } catch (error) {
    next(error);
  }
};
