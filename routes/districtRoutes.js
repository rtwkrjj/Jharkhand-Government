const express = require('express');
const router = express.Router();
const District = require('../models/District');

// GET all districts
router.get('/', async (req, res) => {
  try {
    const districts = await District.find().sort({ name: 1 });
    res.status(200).json({
      success: true,
      count: districts.length,
      data: districts,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

module.exports = router;
