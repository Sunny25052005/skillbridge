const mongoose = require('mongoose');
const { CollaborationRequest } = require('../models/CollaborationRequest');
const { Team } = require('../models/Team');
const { createHttpError, runWithOptionalTransaction } = require('../utils/transaction');

const PUBLIC_COLLAB_USER_FIELDS =
  'name college department graduationYear profileImage skills interests github linkedin';
const PUBLIC_COLLAB_PROJECT_FIELDS =
  'title category status techStack requiredSkills';

const ALLOWED_CREATE_FIELDS = new Set(['senderTeam', 'receiverTeam', 'message']);
const PROTECTED_CREATE_FIELDS = new Set([
  '_id',
  'id',
  'sender',
  'status',
  'teamPairKey',
  'createdAt',
  'updatedAt',
]);

const populateCollaborationQuery = (query) =>
  query
    .populate({
      path: 'senderTeam',
      select: 'name description project leader members maxMembers status',
      populate: [
        { path: 'project', select: PUBLIC_COLLAB_PROJECT_FIELDS },
        { path: 'leader', select: PUBLIC_COLLAB_USER_FIELDS },
      ],
    })
    .populate({
      path: 'receiverTeam',
      select: 'name description project leader members maxMembers status',
      populate: [
        { path: 'project', select: PUBLIC_COLLAB_PROJECT_FIELDS },
        { path: 'leader', select: PUBLIC_COLLAB_USER_FIELDS },
      ],
    })
    .populate('sender', PUBLIC_COLLAB_USER_FIELDS);

const validateCreatePayload = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  for (const key of Object.keys(body)) {
    if (PROTECTED_CREATE_FIELDS.has(key)) {
      return { error: `Field '${key}' is managed by the server and cannot be set manually.` };
    }
    if (!ALLOWED_CREATE_FIELDS.has(key)) {
      return { error: `Unexpected field '${key}' is not allowed.` };
    }
  }

  if (typeof body.senderTeam !== 'string' || !body.senderTeam.trim()) {
    return { error: 'Sending team ID (senderTeam) is required.' };
  }
  if (typeof body.receiverTeam !== 'string' || !body.receiverTeam.trim()) {
    return { error: 'Receiving team ID (receiverTeam) is required.' };
  }

  const senderTeamId = body.senderTeam.trim();
  const receiverTeamId = body.receiverTeam.trim();

  if (
    !mongoose.isValidObjectId(senderTeamId) ||
    !mongoose.isValidObjectId(receiverTeamId)
  ) {
    return { error: 'Invalid senderTeam or receiverTeam ID format.' };
  }

  if (senderTeamId === receiverTeamId) {
    return { error: 'A team cannot send a collaboration request to itself.' };
  }

  let message = '';
  if (body.message !== undefined) {
    if (typeof body.message !== 'string') {
      return { error: 'Collaboration message must be a text string.' };
    }
    message = body.message.trim();
    if (message.length > 500) {
      return { error: 'Collaboration message cannot exceed 500 characters.' };
    }
  }

  return { senderTeamId, receiverTeamId, message };
};

/**
 * Resolves the target team IDs led by the authenticated user. If an explicit
 * ?teamId= query parameter is supplied, verifies it exists and belongs to the leader.
 */
const resolveLedTeamFilter = async (req) => {
  const { teamId } = req.query;
  if (teamId !== undefined && String(teamId).trim() !== '') {
    const trimmed = String(teamId).trim();
    if (!mongoose.isValidObjectId(trimmed)) {
      throw createHttpError(400, 'Invalid team ID format.');
    }
    const team = await Team.findById(trimmed).select('leader');
    if (!team) {
      throw createHttpError(404, 'Team not found.');
    }
    if (team.leader.toString() !== req.user._id.toString()) {
      throw createHttpError(
        403,
        'Forbidden. You can only view collaboration requests for teams you lead.'
      );
    }
    return [team._id];
  }

  return Team.find({ leader: req.user._id }).distinct('_id');
};

/**
 * @desc    Send a collaboration request from a team you lead to another team
 * @route   POST /api/collaborations
 * @access  Private
 */
const sendCollaborationRequest = async (req, res) => {
  try {
    const {
      senderTeamId,
      receiverTeamId,
      message,
      error,
    } = validateCreatePayload(req.body);

    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const createdId = await runWithOptionalTransaction(async (session) => {
      const sessionOpts = session ? { session } : {};
      const teams = await Team.find(
        { _id: { $in: [senderTeamId, receiverTeamId] } },
        null,
        sessionOpts
      );
      const senderTeam = teams.find((t) => t._id.toString() === senderTeamId);
      const receiverTeam = teams.find((t) => t._id.toString() === receiverTeamId);

      if (!senderTeam) {
        throw createHttpError(404, 'Sending team not found.');
      }
      if (!receiverTeam) {
        throw createHttpError(404, 'Receiving team not found.');
      }

      const currentUserId = req.user._id.toString();
      const isMember = senderTeam.members.some(
        (memberId) => memberId.toString() === currentUserId
      );
      const isLeader = senderTeam.leader.toString() === currentUserId;

      if (!isMember || !isLeader) {
        throw createHttpError(
          403,
          'Forbidden. Only the leader of the sending team can initiate collaboration requests.'
        );
      }

      const existingActive = await CollaborationRequest.findOne(
        {
          $or: [
            { senderTeam: senderTeam._id, receiverTeam: receiverTeam._id },
            { senderTeam: receiverTeam._id, receiverTeam: senderTeam._id },
          ],
          status: { $in: ['Pending', 'Accepted'] },
        },
        null,
        sessionOpts
      );

      if (existingActive) {
        throw createHttpError(
          409,
          existingActive.status === 'Accepted'
            ? 'These two teams already have an active collaboration.'
            : 'A pending collaboration request already exists between these two teams.'
        );
      }

      const created = await new CollaborationRequest({
        senderTeam: senderTeam._id,
        receiverTeam: receiverTeam._id,
        sender: req.user._id,
        message,
        status: 'Pending',
      }).save(sessionOpts);

      return created._id;
    });

    const populatedRequest = await populateCollaborationQuery(
      CollaborationRequest.findById(createdId)
    ).lean();

    return res.status(201).json({
      success: true,
      message: 'Collaboration request sent successfully',
      data: populatedRequest,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          'A pending or accepted collaboration request already exists between these teams.',
      });
    }
    if (err.name === 'ValidationError') {
      const firstError = Object.values(err.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({ success: false, message: firstError });
    }
    console.error('Send Collaboration Request Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to send collaboration request.',
    });
  }
};

/**
 * Shared fetcher for sent (`senderTeam`) and received (`receiverTeam`) requests
 * scoped strictly to teams led by the logged-in student.
 */
const fetchLeaderCollaborationRequests = async (req, res, directionField) => {
  try {
    const ledTeamIds = await resolveLedTeamFilter(req);

    const requests =
      ledTeamIds.length === 0
        ? []
        : await populateCollaborationQuery(
            CollaborationRequest.find({
              [directionField]: { $in: ledTeamIds },
            }).sort({ createdAt: -1 })
          ).lean();

    const label = directionField === 'senderTeam' ? 'Sent' : 'Received';
    return res.status(200).json({
      success: true,
      message:
        requests.length > 0
          ? `${label} collaboration requests fetched successfully`
          : `No ${label.toLowerCase()} collaboration requests found`,
      count: requests.length,
      data: requests,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    console.error(`Get ${directionField} Collaborations Error:`, err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch collaboration requests.',
    });
  }
};

/**
 * @desc    View collaboration requests sent by teams led by the logged-in student
 * @route   GET /api/collaborations/sent
 * @access  Private
 */
const getSentCollaborationRequests = (req, res) =>
  fetchLeaderCollaborationRequests(req, res, 'senderTeam');

/**
 * @desc    View collaboration requests received by teams led by the logged-in student
 * @route   GET /api/collaborations/received
 * @access  Private
 */
const getReceivedCollaborationRequests = (req, res) =>
  fetchLeaderCollaborationRequests(req, res, 'receiverTeam');

/**
 * Shared state-transition handler for incoming collaboration decisions
 * (Accept / Reject by receiver team's leader only).
 */
const processIncomingCollaboration = async (req, res, targetStatus) => {
  try {
    const { requestId } = req.params;
    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid collaboration request ID format.',
      });
    }

    const updatedId = await runWithOptionalTransaction(async (session) => {
      const sessionOpts = session ? { session } : {};
      const existing = await CollaborationRequest.findById(
        requestId,
        null,
        sessionOpts
      );
      if (!existing) {
        throw createHttpError(404, 'Collaboration request not found.');
      }

      const receiverTeam = await Team.findById(
        existing.receiverTeam,
        null,
        sessionOpts
      );
      if (!receiverTeam) {
        throw createHttpError(404, 'Receiving team not found.');
      }

      if (receiverTeam.leader.toString() !== req.user._id.toString()) {
        throw createHttpError(
          403,
          `Forbidden. Only the receiving team's leader can ${targetStatus === 'Accepted' ? 'accept' : 'reject'} this request.`
        );
      }

      if (existing.status !== 'Pending') {
        throw createHttpError(
          409,
          `This collaboration request has already been ${existing.status.toLowerCase()}.`
        );
      }

      if (targetStatus === 'Accepted') {
        const duplicateAccepted = await CollaborationRequest.findOne(
          {
            _id: { $ne: existing._id },
            $or: [
              {
                senderTeam: existing.senderTeam,
                receiverTeam: existing.receiverTeam,
              },
              {
                senderTeam: existing.receiverTeam,
                receiverTeam: existing.senderTeam,
              },
            ],
            status: 'Accepted',
          },
          null,
          sessionOpts
        );
        if (duplicateAccepted) {
          throw createHttpError(
            409,
            'These two teams already have an active collaboration.'
          );
        }
      }

      const updated = await CollaborationRequest.findOneAndUpdate(
        { _id: existing._id, status: 'Pending' },
        { $set: { status: targetStatus } },
        { returnDocument: 'after', ...sessionOpts }
      );
      if (!updated) {
        throw createHttpError(409, 'This collaboration request has already been processed.');
      }

      return updated._id;
    });

    const populated = await populateCollaborationQuery(
      CollaborationRequest.findById(updatedId)
    ).lean();

    return res.status(200).json({
      success: true,
      message:
        targetStatus === 'Accepted'
          ? 'Collaboration request accepted.'
          : 'Collaboration request rejected.',
      data: populated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'These two teams already have an active collaboration.',
      });
    }
    console.error(`Process Collaboration (${targetStatus}) Error:`, err.message);
    return res.status(500).json({
      success: false,
      message: `Failed to ${targetStatus === 'Accepted' ? 'accept' : 'reject'} collaboration request.`,
    });
  }
};

/**
 * @desc    Accept a pending collaboration request (receiving team leader only)
 * @route   PATCH /api/collaborations/:requestId/accept
 * @access  Private
 */
const acceptCollaborationRequest = (req, res) =>
  processIncomingCollaboration(req, res, 'Accepted');

/**
 * @desc    Reject a pending collaboration request (receiving team leader only)
 * @route   PATCH /api/collaborations/:requestId/reject
 * @access  Private
 */
const rejectCollaborationRequest = (req, res) =>
  processIncomingCollaboration(req, res, 'Rejected');

/**
 * @desc    Cancel a pending sent collaboration request (sending team leader only)
 * @route   DELETE /api/collaborations/:requestId
 * @access  Private
 */
const cancelCollaborationRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid collaboration request ID format.',
      });
    }

    const updatedId = await runWithOptionalTransaction(async (session) => {
      const sessionOpts = session ? { session } : {};
      const existing = await CollaborationRequest.findById(
        requestId,
        null,
        sessionOpts
      );
      if (!existing) {
        throw createHttpError(404, 'Collaboration request not found.');
      }

      const senderTeam = await Team.findById(
        existing.senderTeam,
        null,
        sessionOpts
      );
      if (!senderTeam) {
        throw createHttpError(404, 'Sending team not found.');
      }

      if (senderTeam.leader.toString() !== req.user._id.toString()) {
        throw createHttpError(
          403,
          'Forbidden. Only the sending team leader can cancel this collaboration request.'
        );
      }

      if (existing.status !== 'Pending') {
        throw createHttpError(
          409,
          `Only pending requests can be cancelled. This request is already ${existing.status.toLowerCase()}.`
        );
      }

      const updated = await CollaborationRequest.findOneAndUpdate(
        { _id: existing._id, status: 'Pending' },
        { $set: { status: 'Cancelled' } },
        { returnDocument: 'after', ...sessionOpts }
      );
      if (!updated) {
        throw createHttpError(409, 'This collaboration request has already been processed.');
      }

      return updated._id;
    });

    const populated = await populateCollaborationQuery(
      CollaborationRequest.findById(updatedId)
    ).lean();

    return res.status(200).json({
      success: true,
      message: 'Collaboration request cancelled successfully.',
      data: populated,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    console.error('Cancel Collaboration Request Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to cancel collaboration request.',
    });
  }
};

module.exports = {
  sendCollaborationRequest,
  getSentCollaborationRequests,
  getReceivedCollaborationRequests,
  acceptCollaborationRequest,
  rejectCollaborationRequest,
  cancelCollaborationRequest,
};
