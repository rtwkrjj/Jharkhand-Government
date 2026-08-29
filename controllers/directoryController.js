const DirectoryItem = require('../models/DirectoryItem');
const { APIError } = require('../middleware/errorHandler');
const logger = require('../config/logger');

// @desc    Get all directory items with filtering, search, pagination, and sorting
// @route   GET /api/v1/directory
// @access  Public
exports.getDirectoryItems = async (req, res, next) => {
  try {
    const { category, district, status = 'published', search, sort = 'order', page = 1, limit = 50 } = req.query;

    const query = { status };

    if (category && category !== 'All') {
      query.category = category;
    }

    if (district && district !== 'All' && district !== 'All Jharkhand') {
      query.district = district;
    }

    if (search) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { domain: searchRegex },
        { tags: searchRegex },
        { category: searchRegex },
        { district: searchRegex },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const total = await DirectoryItem.countDocuments(query);
    const items = await DirectoryItem.find(query)
      .sort(sort === 'title' ? { title: 1 } : { order: 1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      count: items.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Fast search directory items by query
// @route   GET /api/v1/directory/search
// @access  Public
exports.searchDirectory = async (req, res, next) => {
  try {
    const { q, category, district } = req.query;

    if (!q || q.trim() === '') {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    const cleanQuery = q.trim();
    const regex = new RegExp(cleanQuery, 'i');

    const filter = {
      status: 'published',
      $or: [
        { title: regex },
        { domain: regex },
        { description: regex },
        { tags: regex },
        { category: regex },
        { district: regex },
      ],
    };

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (district && district !== 'All' && district !== 'All Jharkhand') {
      filter.district = district;
    }

    const items = await DirectoryItem.find(filter)
      .limit(30)
      .sort({ isVerified: -1, order: 1 });

    res.status(200).json({
      success: true,
      query: cleanQuery,
      count: items.length,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single directory item by ID
// @route   GET /api/v1/directory/:id
// @access  Public
exports.getDirectoryItemById = async (req, res, next) => {
  try {
    const item = await DirectoryItem.findById(req.params.id).populate('createdBy', 'name email');

    if (!item) {
      return next(new APIError(`Directory entry not found with ID ${req.params.id}`, 404));
    }

    res.status(200).json({
      success: true,
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new directory entry
// @route   POST /api/v1/directory
// @access  Private (Admin, Officer)
exports.createDirectoryItem = async (req, res, next) => {
  try {
    const itemData = {
      ...req.body,
      createdBy: req.user.id,
    };

    const item = await DirectoryItem.create(itemData);

    logger.info(`Directory item created: "${item.title}" by ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: 'Directory entry created successfully',
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update directory entry
// @route   PUT /api/v1/directory/:id
// @access  Private (Admin, Officer)
exports.updateDirectoryItem = async (req, res, next) => {
  try {
    let item = await DirectoryItem.findById(req.params.id);

    if (!item) {
      return next(new APIError(`Directory entry not found with ID ${req.params.id}`, 404));
    }

    item = await DirectoryItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    logger.info(`Directory item updated: "${item.title}" (ID: ${item._id}) by ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: 'Directory entry updated successfully',
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete directory entry
// @route   DELETE /api/v1/directory/:id
// @access  Private (Admin)
exports.deleteDirectoryItem = async (req, res, next) => {
  try {
    const item = await DirectoryItem.findById(req.params.id);

    if (!item) {
      return next(new APIError(`Directory entry not found with ID ${req.params.id}`, 404));
    }

    await DirectoryItem.findByIdAndDelete(req.params.id);

    logger.warn(`Directory item deleted: "${item.title}" (ID: ${item._id}) by ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: 'Directory entry deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get portal stats summary
// @route   GET /api/v1/directory/stats/summary
// @access  Public
exports.getDirectoryStats = async (req, res, next) => {
  try {
    const totalVerified = await DirectoryItem.countDocuments({ status: 'published', isVerified: true });
    const totalItems = await DirectoryItem.countDocuments({ status: 'published' });

    const categoryBreakdown = await DirectoryItem.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const districtBreakdown = await DirectoryItem.aggregate([
      { $match: { status: 'published', district: { $ne: 'All Jharkhand' } } },
      { $group: { _id: '$district', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalVerified,
        totalItems,
        categoriesCount: 10,
        districtsCount: 24,
        lastUpdated: new Date().toISOString(),
        categoryBreakdown,
        districtBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};
