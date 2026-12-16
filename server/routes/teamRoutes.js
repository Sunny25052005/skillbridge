const express = require('express');
const {
  createTeam,
  getAllTeams,
  getMyTeams,
} = require('../controllers/teamController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All team routes require an authenticated student JWT
router.use(protect);

// @route   GET /api/teams/my
// @desc    Fetch teams led by or joined by the logged-in student
// @access  Private
router.get('/my', getMyTeams);

// @route   POST /api/teams
// @desc    Create a team for an owned project
// @access  Private
router.post('/', createTeam);

// @route   GET /api/teams
// @desc    Fetch all teams
// @access  Private
router.get('/', getAllTeams);

module.exports = router;
