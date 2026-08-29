const express = require('express');
const router = express.Router();
const { getCategories, getDistricts } = require('../controllers/lookupController');

router.get('/categories', getCategories);
router.get('/districts', getDistricts);

module.exports = router;
