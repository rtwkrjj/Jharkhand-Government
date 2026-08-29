const Category = require('../models/Category');
const District = require('../models/District');
const DirectoryItem = require('../models/DirectoryItem');

// @desc    Get all categories with active entry counts
// @route   GET /api/v1/lookups/categories
// @access  Public
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ order: 1 });

    const counts = await DirectoryItem.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    counts.forEach((c) => {
      countMap[c._id] = c.count;
    });

    const enriched = categories.map((cat) => ({
      _id: cat._id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      count: countMap[cat.name] || 0,
    }));

    res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all 24 districts of Jharkhand
// @route   GET /api/v1/lookups/districts
// @access  Public
exports.getDistricts = async (req, res, next) => {
  try {
    const districts = await District.find().sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: districts.length,
      data: districts,
    });
  } catch (error) {
    next(error);
  }
};
