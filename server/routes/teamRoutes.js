const express = require('express');
const {
  createTeam,
  getAllTeams,
  getMyTeams,
  getTeamMembers,
  removeTeamMember,
  leaveTeam,
  updateTeamInfo,
} = require('../controllers/teamController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All team routes require an authenticated student JWT
router.use(protect);

// @route   GET /api/teams/my
// @desc    Fetch teams led by or joined by the logged-in student (before /:teamId)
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

// @route   GET /api/teams/:teamId/members
// @desc    Fetch populated team info and safe member list
// @access  Private
router.get('/:teamId/members', getTeamMembers);

// @route   DELETE /api/teams/:teamId/members/:userId
// @desc    Remove a member from a team (leader only)
// @access  Private
router.delete('/:teamId/members/:userId', removeTeamMember);

// @route   DELETE /api/teams/:teamId/leave
// @desc    Leave a team as a regular member
// @access  Private
router.delete('/:teamId/leave', leaveTeam);

// @route   PUT /api/teams/:teamId
// @desc    Update team name, description, or capacity (leader only)
// @access  Private
router.put('/:teamId', updateTeamInfo);

module.exports = router;
