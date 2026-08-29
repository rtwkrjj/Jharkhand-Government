const mongoose = require('mongoose');

const directoryItemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide the department or office title'],
      trim: true,
      maxlength: [250, 'Title cannot exceed 250 characters'],
    },
    url: {
      type: String,
      required: [true, 'Please provide the official website URL'],
      trim: true,
      match: [
        /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/i,
        'Please provide a valid URL',
      ],
    },
    domain: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'State Portal',
        'Departments',
        'Commissions / Committees',
        'Statutory / Autonomous Bodies',
        'Directorates / Commissionerates',
        'Boards / Undertakings',
        'PSUs / JVs / Companies / Societies',
        'Academies / Institutions',
        'Districts',
        'Schemes / Programmes / Missions',
        'Others',
      ],
      default: 'Departments',
    },
    district: {
      type: String,
      enum: [
        'All Jharkhand',
        'Bokaro',
        'Chatra',
        'Deoghar',
        'Dhanbad',
        'Dumka',
        'East Singhbhum',
        'Garhwa',
        'Giridih',
        'Godda',
        'Gumla',
        'Hazaribagh',
        'Jamtara',
        'Khunti',
        'Koderma',
        'Latehar',
        'Lohardaga',
        'Pakur',
        'Palamu',
        'Ramgarh',
        'Ranchi',
        'Sahibganj',
        'Saraikela Kharsawan',
        'Simdega',
        'West Singhbhum',
      ],
      default: 'All Jharkhand',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    verificationAgency: {
      type: String,
      default: 'Government of Jharkhand / NIC',
    },
    lastVerifiedDate: {
      type: Date,
      default: Date.now,
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    status: {
      type: String,
      enum: ['published', 'pending_review', 'archived'],
      default: 'published',
    },
    order: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Auto-extract domain from URL
directoryItemSchema.pre('save', function (next) {
  if (this.url) {
    try {
      let cleanUrl = this.url;
      if (!/^https?:\/\//i.test(cleanUrl)) {
        cleanUrl = 'https://' + cleanUrl;
      }
      const urlObj = new URL(cleanUrl);
      this.domain = urlObj.hostname.replace(/^www\./, '');
    } catch (e) {
      this.domain = this.url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0];
    }
  }
  next();
});

// Text indexing for fast search
directoryItemSchema.index({
  title: 'text',
  description: 'text',
  domain: 'text',
  tags: 'text',
  category: 'text',
  district: 'text',
});

module.exports = mongoose.model('DirectoryItem', directoryItemSchema);
