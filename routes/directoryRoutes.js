const express = require('express');
const router = express.Router();
const {
  getDirectoryItems,
  searchDirectory,
  getDirectoryItemById,
  createDirectoryItem,
  updateDirectoryItem,
  deleteDirectoryItem,
  getDirectoryStats,
} = require('../controllers/directoryController');
const { protect, authorize } = require('../middleware/auth');
const {
  directoryCreateValidator,
  directoryUpdateValidator,
  searchQueryValidator,
} = require('../middleware/validator');

// Public routes
router.get('/', searchQueryValidator, getDirectoryItems);
router.get('/search', searchDirectory);
router.get('/stats/summary', getDirectoryStats);
router.get('/:id', getDirectoryItemById);

// Protected routes (Admin & Officer)
router.post('/', protect, authorize('admin', 'officer'), directoryCreateValidator, createDirectoryItem);
router.put('/:id', protect, authorize('admin', 'officer'), directoryUpdateValidator, updateDirectoryItem);

// Protected route (Admin only)
router.delete('/:id', protect, authorize('admin'), deleteDirectoryItem);

module.exports = router;
