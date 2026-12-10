const express = require('express');

const router = express.Router();

// @route   GET /api/health
// @desc    Verify that the SkillBridge Express API is running
// @access  Public
router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SkillBridge API is running!',
    project: 'SkillBridge',
  });
});

module.exports = router;
