const mongoose = require('mongoose');
const { JoinRequest } = require('../models/JoinRequest');
const { Team } = require('../models/Team');

const PUBLIC_REQUESTER_FIELDS =
  'name college department graduationYear bio profileImage skills experienceLevel availability github linkedin';
const PUBLIC_TEAM_SUMMARY_FIELDS = 'name description status maxMembers members leader project';
const PUBLIC_PROJECT_SUMMARY_FIELDS = 'title category status';
const PUBLIC_LEADER_SUMMARY_FIELDS = 'name college department';

const ALLOWED_SEND_FIELDS = new Set(['message']);

const createHttpError = (status, message) => {
  const err = new Error(message);
  err.statusCode = status;
  return err;
};

/**
 * Executes a callback inside a MongoDB transaction when supported (replica set),
 * falling back cleanly without a transaction on standalone instances.
 */
const runWithOptionalTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const isStandaloneError =
      typeof err.message === 'string' &&
      err.message.includes('Transaction numbers are only allowed on a replica set');
    if (isStandaloneError) {
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

/**
 * @desc    Send a request to join a team
 * @route   POST /api/teams/:teamId/join-requests
 * @access  Private
 */
const sendJoinRequest = async (req, res) => {
  try {
    const { teamId } = req.params;
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid team ID format.',
      });
    }

    const body = req.body || {};
    if (typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        message: 'Request body must be a JSON object.',
      });
    }

    for (const key of Object.keys(body)) {
      if (!ALLOWED_SEND_FIELDS.has(key)) {
        return res.status(400).json({
          success: false,
          message: `Field '${key}' cannot be supplied when sending a join request.`,
        });
      }
    }

    let message = '';
    if (body.message !== undefined) {
      if (typeof body.message !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Joining message must be a text string.',
        });
      }
      message = body.message.trim();
      if (message.length > 500) {
        return res.status(400).json({
          success: false,
          message: 'Joining message cannot exceed 500 characters.',
        });
      }
    }

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found.',
      });
    }

    const currentUserId = req.user._id.toString();
    if (team.leader.toString() === currentUserId) {
      return res.status(400).json({
        success: false,
        message: 'Team leaders cannot send a join request to their own team.',
      });
    }

    const alreadyMember = team.members.some(
      (memberId) => memberId.toString() === currentUserId
    );
    if (alreadyMember) {
      return res.status(409).json({
        success: false,
        message: 'You are already a member of this team.',
      });
    }

    if (team.status === 'Closed') {
      return res.status(409).json({
        success: false,
        message: 'This team is currently closed to new requests.',
      });
    }

    if (team.members.length >= team.maxMembers || team.status === 'Full') {
      return res.status(409).json({
        success: false,
        message: 'This team has already reached maximum capacity.',
      });
    }

    const existingPending = await JoinRequest.findOne({
      team: team._id,
      requester: req.user._id,
      status: 'Pending',
    });
    if (existingPending) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending join request for this team.',
      });
    }

    const createdRequest = await JoinRequest.create({
      team: team._id,
      requester: req.user._id,
      message,
      status: 'Pending',
    });

    const populatedRequest = await JoinRequest.findById(createdRequest._id)
      .populate({
        path: 'team',
        select: PUBLIC_TEAM_SUMMARY_FIELDS,
        populate: [
          { path: 'project', select: PUBLIC_PROJECT_SUMMARY_FIELDS },
          { path: 'leader', select: PUBLIC_LEADER_SUMMARY_FIELDS },
        ],
      })
      .populate('requester', PUBLIC_REQUESTER_FIELDS)
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Join request sent successfully',
      data: populatedRequest,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending join request for this team.',
      });
    }
    if (err.name === 'ValidationError') {
      const firstError = Object.values(err.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({ success: false, message: firstError });
    }
    console.error('Send Join Request Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to send join request.',
    });
  }
};

/**
 * @desc    Fetch join requests sent by the currently logged-in student
 * @route   GET /api/join-requests/my
 * @access  Private
 */
const getMySentRequests = async (req, res) => {
  try {
    const requests = await JoinRequest.find({ requester: req.user._id })
      .populate({
        path: 'team',
        select: PUBLIC_TEAM_SUMMARY_FIELDS,
        populate: [
          { path: 'project', select: PUBLIC_PROJECT_SUMMARY_FIELDS },
          { path: 'leader', select: PUBLIC_LEADER_SUMMARY_FIELDS },
        ],
      })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message:
        requests.length > 0
          ? 'Sent join requests fetched successfully'
          : 'You have not sent any join requests yet',
      count: requests.length,
      data: requests,
    });
  } catch (err) {
    console.error('Get My Sent Requests Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch your sent join requests.',
    });
  }
};

/**
 * @desc    Fetch pending incoming join requests for a team (team leader only)
 * @route   GET /api/teams/:teamId/join-requests
 * @access  Private
 */
const getIncomingRequests = async (req, res) => {
  try {
    const { teamId } = req.params;
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid team ID format.',
      });
    }

    const team = await Team.findById(teamId).lean();
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found.',
      });
    }

    if (team.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the team leader can view incoming join requests.',
      });
    }

    const requests = await JoinRequest.find({
      team: team._id,
      status: 'Pending',
    })
      .populate('requester', PUBLIC_REQUESTER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message:
        requests.length > 0
          ? 'Incoming join requests fetched successfully'
          : 'No pending join requests for this team',
      count: requests.length,
      data: requests,
    });
  } catch (err) {
    console.error('Get Incoming Requests Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch incoming join requests.',
    });
  }
};

/**
 * @desc    Cancel a pending join request created by the logged-in student
 * @route   DELETE /api/join-requests/:requestId
 * @access  Private
 */
const cancelJoinRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid join request ID format.',
      });
    }

    const joinRequest = await JoinRequest.findById(requestId);
    if (!joinRequest) {
      return res.status(404).json({
        success: false,
        message: 'Join request not found.',
      });
    }

    if (joinRequest.requester.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only cancel your own join requests.',
      });
    }

    if (joinRequest.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `Only pending requests can be cancelled. Current status: ${joinRequest.status}.`,
      });
    }

    joinRequest.status = 'Cancelled';
    await joinRequest.save();

    return res.status(200).json({
      success: true,
      message: 'Join request cancelled successfully',
      data: joinRequest,
    });
  } catch (err) {
    console.error('Cancel Join Request Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to cancel join request.',
    });
  }
};

/**
 * @desc    Accept a pending join request and add the requester to the team (leader only)
 * @route   PATCH /api/join-requests/:requestId/accept
 * @access  Private
 */
const acceptJoinRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid join request ID format.',
      });
    }

    const result = await runWithOptionalTransaction(async (session) => {
      const sessionOpts = session ? { session } : {};

      const existingRequest = await JoinRequest.findById(requestId, null, sessionOpts);
      if (!existingRequest) {
        throw createHttpError(404, 'Join request not found.');
      }

      const team = await Team.findById(existingRequest.team, null, sessionOpts);
      if (!team) {
        throw createHttpError(404, 'Associated team not found.');
      }

      const leaderId = req.user._id.toString();
      if (team.leader.toString() !== leaderId) {
        throw createHttpError(
          403,
          'Forbidden. Only the team leader can accept join requests.'
        );
      }

      if (existingRequest.requester.toString() === leaderId) {
        throw createHttpError(400, 'You cannot accept your own join request.');
      }

      if (existingRequest.status !== 'Pending') {
        throw createHttpError(
          409,
          `This join request has already been ${existingRequest.status.toLowerCase()}.`
        );
      }

      const isAlreadyMember = team.members.some(
        (m) => m.toString() === existingRequest.requester.toString()
      );
      if (isAlreadyMember) {
        throw createHttpError(409, 'Student is already a member of this team.');
      }

      if (team.status === 'Closed') {
        throw createHttpError(409, 'This team is closed and cannot accept new members.');
      }

      if (team.members.length >= team.maxMembers) {
        throw createHttpError(409, 'Team has already reached maximum capacity.');
      }

      // Atomically claim the Pending status to avoid duplicate concurrent accepts
      const acceptedRequest = await JoinRequest.findOneAndUpdate(
        { _id: existingRequest._id, status: 'Pending' },
        { $set: { status: 'Accepted' } },
        { returnDocument: 'after', ...sessionOpts }
      );
      if (!acceptedRequest) {
        throw createHttpError(409, 'This join request has already been processed.');
      }

      // Atomically add member ONLY if still under capacity and not already present
      const updatedTeam = await Team.findOneAndUpdate(
        {
          _id: team._id,
          status: { $ne: 'Closed' },
          members: { $ne: existingRequest.requester },
          $expr: { $lt: [{ $size: '$members' }, '$maxMembers'] },
        },
        { $addToSet: { members: existingRequest.requester } },
        { returnDocument: 'after', ...sessionOpts }
      );

      if (!updatedTeam) {
        throw createHttpError(
          409,
          'Team reached maximum capacity or student is already a member.'
        );
      }

      if (
        updatedTeam.members.length >= updatedTeam.maxMembers &&
        updatedTeam.status === 'Open'
      ) {
        updatedTeam.status = 'Full';
        await updatedTeam.save(sessionOpts);
      }

      return { acceptedRequest, updatedTeam };
    });

    const populatedRequest = await JoinRequest.findById(result.acceptedRequest._id)
      .populate('requester', PUBLIC_REQUESTER_FIELDS)
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Join request accepted and student added to the team.',
      data: {
        joinRequest: populatedRequest,
        teamMemberCount: result.updatedTeam.members.length,
        maxMembers: result.updatedTeam.maxMembers,
        teamStatus: result.updatedTeam.status,
      },
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    console.error('Accept Join Request Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to accept join request.',
    });
  }
};

/**
 * @desc    Reject a pending join request (team leader only)
 * @route   PATCH /api/join-requests/:requestId/reject
 * @access  Private
 */
const rejectJoinRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid join request ID format.',
      });
    }

    const joinRequest = await JoinRequest.findById(requestId);
    if (!joinRequest) {
      return res.status(404).json({
        success: false,
        message: 'Join request not found.',
      });
    }

    const team = await Team.findById(joinRequest.team);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Associated team not found.',
      });
    }

    if (team.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the team leader can reject join requests.',
      });
    }

    if (joinRequest.requester.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot reject your own join request.',
      });
    }

    const rejectedRequest = await JoinRequest.findOneAndUpdate(
      { _id: joinRequest._id, status: 'Pending' },
      { $set: { status: 'Rejected' } },
      { returnDocument: 'after' }
    ).populate('requester', PUBLIC_REQUESTER_FIELDS);

    if (!rejectedRequest) {
      return res.status(409).json({
        success: false,
        message: `This join request has already been ${joinRequest.status.toLowerCase()}.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Join request rejected.',
      data: rejectedRequest,
    });
  } catch (err) {
    console.error('Reject Join Request Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to reject join request.',
    });
  }
};

module.exports = {
  sendJoinRequest,
  getMySentRequests,
  getIncomingRequests,
  cancelJoinRequest,
  acceptJoinRequest,
  rejectJoinRequest,
};
