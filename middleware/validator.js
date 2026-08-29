const { body, query, param, validationResult } = require('express-validator');

// Middleware to handle validation errors
const validate = (validations) => {
  return async (req, res, next) => {
    for (let validation of validations) {
      const result = await validation.run(req);
      if (result.errors.length) break;
    }

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((err) => ({
        field: err.path || err.param,
        message: err.msg,
      })),
    });
  };
};

// Auth Validations
exports.registerValidator = validate([
  body('name').trim().notEmpty().withMessage('Full name is required').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('role').optional().isIn(['citizen', 'officer', 'admin']).withMessage('Invalid role'),
  body('department').optional().trim(),
]);

exports.loginValidator = validate([
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
]);

// Directory Item Validations
exports.directoryCreateValidator = validate([
  body('title').trim().notEmpty().withMessage('Entity or Department title is required').isLength({ max: 250 }),
  body('url').trim().notEmpty().withMessage('Official URL is required').isURL({ require_protocol: false }).withMessage('Must be a valid URL'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('district').optional().trim(),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('contactEmail').optional({ checkFalsy: true }).isEmail().withMessage('Invalid contact email'),
  body('contactPhone').optional().trim(),
  body('tags').optional().isArray(),
]);

exports.directoryUpdateValidator = validate([
  param('id').isMongoId().withMessage('Invalid Directory Item ID'),
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty').isLength({ max: 250 }),
  body('url').optional().trim().isURL({ require_protocol: false }).withMessage('Must be a valid URL'),
  body('category').optional().trim().notEmpty(),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('contactEmail').optional({ checkFalsy: true }).isEmail().withMessage('Invalid contact email'),
]);

// Submission Validations
exports.submissionCreateValidator = validate([
  body('title').trim().notEmpty().withMessage('Official site title is required'),
  body('url').trim().notEmpty().withMessage('Website URL is required').isURL({ require_protocol: false }).withMessage('Must be a valid URL'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('applicantName').trim().notEmpty().withMessage('Your name is required'),
  body('applicantEmail').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('justification').optional().trim(),
]);

// Search and Query Validations
exports.searchQueryValidator = validate([
  query('q').optional().trim(),
  query('category').optional().trim(),
  query('district').optional().trim(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
]);
