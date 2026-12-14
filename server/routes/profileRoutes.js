const express = require('express');
const {
  getMyProfile,
  updateMyProfile,
} = require('../controllers/profileController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/profile/me
// @desc    Get current authenticated student's profile
// @access  Private
router.get('/me', protect, getMyProfile);

// @route   PUT /api/profile/me
// @desc    Update current authenticated student's profile
// @access  Private
router.put('/me', protect, updateMyProfile);

module.exports = router;
