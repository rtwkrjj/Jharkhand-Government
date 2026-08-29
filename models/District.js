const mongoose = require('mongoose');

const districtSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'District name is required'],
      unique: true,
      trim: true,
    },
    headquarters: {
      type: String,
      trim: true,
    },
    officialPortal: {
      type: String,
      trim: true,
    },
    division: {
      type: String,
      enum: ['North Chotanagpur', 'South Chotanagpur', 'Santhal Pargana', 'Palamu', 'Kolhan'],
      default: 'South Chotanagpur',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('District', districtSchema);
