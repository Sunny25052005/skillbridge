const express = require('express');
const { getAllDevelopers } = require('../controllers/developerController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/developers
// @desc    Discover and search other student developers
// @access  Private
router.get('/', protect, getAllDevelopers);

module.exports = router;
