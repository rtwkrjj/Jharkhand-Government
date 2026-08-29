const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide the department or entity title'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    url: {
      type: String,
      required: [true, 'Please provide the official URL'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Please select a category'],
    },
    district: {
      type: String,
      default: 'All Jharkhand',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    applicantName: {
      type: String,
      required: [true, 'Please provide your name'],
      trim: true,
    },
    applicantEmail: {
      type: String,
      required: [true, 'Please provide your email address'],
      trim: true,
      lowercase: true,
    },
    applicantPhone: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
    },
    justification: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    adminNotes: {
      type: String,
      trim: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Submission', submissionSchema);
