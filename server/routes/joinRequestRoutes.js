const express = require('express');
const {
  sendJoinRequest,
  getMySentRequests,
  getIncomingRequests,
  cancelJoinRequest,
  acceptJoinRequest,
  rejectJoinRequest,
} = require('../controllers/joinRequestController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All join request endpoints require an authenticated student JWT
router.use(protect);

// @route   POST /api/teams/:teamId/join-requests
// @desc    Send a request to join a team
// @access  Private
router.post('/teams/:teamId/join-requests', sendJoinRequest);

// @route   GET /api/teams/:teamId/join-requests
// @desc    Get pending incoming join requests for a team (leader only)
// @access  Private
router.get('/teams/:teamId/join-requests', getIncomingRequests);

// @route   GET /api/join-requests/my
// @desc    Get join requests sent by the currently logged-in student
// @access  Private
router.get('/join-requests/my', getMySentRequests);

// @route   DELETE /api/join-requests/:requestId
// @desc    Cancel a pending join request (requester only)
// @access  Private
router.delete('/join-requests/:requestId', cancelJoinRequest);

// @route   PATCH /api/join-requests/:requestId/accept
// @desc    Accept a pending join request and add student to team (leader only)
// @access  Private
router.patch('/join-requests/:requestId/accept', acceptJoinRequest);

// @route   PATCH /api/join-requests/:requestId/reject
// @desc    Reject a pending join request (leader only)
// @access  Private
router.patch('/join-requests/:requestId/reject', rejectJoinRequest);

module.exports = router;
