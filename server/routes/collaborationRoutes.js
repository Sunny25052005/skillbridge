const express = require('express');
const {
  sendCollaborationRequest,
  getSentCollaborationRequests,
  getReceivedCollaborationRequests,
  acceptCollaborationRequest,
  rejectCollaborationRequest,
  cancelCollaborationRequest,
} = require('../controllers/collaborationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All collaboration endpoints require an authenticated student JWT
router.use(protect);

// Static routes declared before parameterized :requestId routes
router.get('/sent', getSentCollaborationRequests);
router.get('/received', getReceivedCollaborationRequests);
router.post('/', sendCollaborationRequest);

router.patch('/:requestId/accept', acceptCollaborationRequest);
router.patch('/:requestId/reject', rejectCollaborationRequest);
router.delete('/:requestId', cancelCollaborationRequest);

module.exports = router;
