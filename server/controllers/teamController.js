const mongoose = require('mongoose');
const { Project } = require('../models/Project');
const { Team, VALID_TEAM_STATUSES } = require('../models/Team');
const { createHttpError, runWithOptionalTransaction } = require('../utils/transaction');

const PUBLIC_TEAM_USER_FIELDS =
  'name college department graduationYear bio profileImage skills interests experienceLevel availability github linkedin';
const PUBLIC_TEAM_PROJECT_FIELDS =
  'title category status owner techStack requiredSkills';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ALLOWED_TEAM_FIELDS = new Set([
  'name',
  'description',
  'project',
  'maxMembers',
  'status',
]);

const PROTECTED_TEAM_FIELDS = new Set([
  '_id',
  'id',
  'leader',
  'members',
  'createdAt',
  'updatedAt',
]);

const ALLOWED_UPDATE_TEAM_FIELDS = new Set(['name', 'description', 'maxMembers']);
const PROTECTED_UPDATE_TEAM_FIELDS = new Set([
  '_id',
  'id',
  'leader',
  'members',
  'project',
  'createdAt',
  'updatedAt',
]);

const populateTeamQuery = (query) =>
  query
    .populate('project', PUBLIC_TEAM_PROJECT_FIELDS)
    .populate('leader', PUBLIC_TEAM_USER_FIELDS)
    .populate('members', PUBLIC_TEAM_USER_FIELDS);

/**
 * Validates incoming team creation payload against allowlisted fields.
 */
const validateCreateTeamPayload = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  for (const key of Object.keys(body)) {
    if (PROTECTED_TEAM_FIELDS.has(key)) {
      return { error: `Field '${key}' is managed by the server and cannot be set manually.` };
    }
    if (!ALLOWED_TEAM_FIELDS.has(key)) {
      return { error: `Unexpected field '${key}' is not allowed.` };
    }
  }

  if (typeof body.name !== 'string' || !body.name.trim()) {
    return { error: 'Team name is required.' };
  }
  const name = body.name.trim();
  if (name.length < 3 || name.length > 80) {
    return { error: 'Team name must be between 3 and 80 characters.' };
  }

  if (typeof body.description !== 'string' || !body.description.trim()) {
    return { error: 'Team description is required.' };
  }
  const description = body.description.trim();
  if (description.length < 10 || description.length > 1000) {
    return { error: 'Team description must be between 10 and 1000 characters.' };
  }

  if (typeof body.project !== 'string' || !body.project.trim()) {
    return { error: 'Related project ID is required.' };
  }
  const projectId = body.project.trim();
  if (!mongoose.isValidObjectId(projectId)) {
    return { error: 'Invalid project ID format.' };
  }

  let maxMembers = 4;
  if (body.maxMembers !== undefined && body.maxMembers !== '') {
    const parsedMax = Number(body.maxMembers);
    if (!Number.isInteger(parsedMax) || parsedMax < 2 || parsedMax > 20) {
      return { error: 'Maximum team size must be a whole number between 2 and 20.' };
    }
    maxMembers = parsedMax;
  }

  let status = 'Open';
  if (body.status !== undefined) {
    if (
      typeof body.status !== 'string' ||
      !VALID_TEAM_STATUSES.includes(body.status.trim())
    ) {
      return {
        error: `Team status must be one of: ${VALID_TEAM_STATUSES.join(', ')}.`,
      };
    }
    status = body.status.trim();
  }

  return {
    payload: {
      name,
      description,
      projectId,
      maxMembers,
      status,
    },
  };
};

/**
 * Validates partial/full team metadata updates (leader cannot change leader, members, or project).
 */
const validateUpdateTeamPayload = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  for (const key of Object.keys(body)) {
    if (PROTECTED_UPDATE_TEAM_FIELDS.has(key)) {
      return { error: `Field '${key}' cannot be modified through team updates.` };
    }
    if (!ALLOWED_UPDATE_TEAM_FIELDS.has(key)) {
      return { error: `Unexpected field '${key}' is not allowed.` };
    }
  }

  const payload = {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      return { error: 'Team name cannot be empty.' };
    }
    const name = body.name.trim();
    if (name.length < 3 || name.length > 80) {
      return { error: 'Team name must be between 3 and 80 characters.' };
    }
    payload.name = name;
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || !body.description.trim()) {
      return { error: 'Team description cannot be empty.' };
    }
    const description = body.description.trim();
    if (description.length < 10 || description.length > 1000) {
      return { error: 'Team description must be between 10 and 1000 characters.' };
    }
    payload.description = description;
  }

  if (body.maxMembers !== undefined) {
    const parsedMax = Number(body.maxMembers);
    if (!Number.isInteger(parsedMax) || parsedMax < 2 || parsedMax > 20) {
      return { error: 'Maximum team size must be a whole number between 2 and 20.' };
    }
    payload.maxMembers = parsedMax;
  }

  if (Object.keys(payload).length === 0) {
    return { error: 'Please provide name, description, or maxMembers to update.' };
  }

  return { payload };
};

/**
 * @desc    Create a new team for a project owned by the logged-in student
 * @route   POST /api/teams
 * @access  Private
 */
const createTeam = async (req, res) => {
  try {
    const { payload, error } = validateCreateTeamPayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const project = await Project.findById(payload.projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Selected project not found.',
      });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the project owner can create a team for this project.',
      });
    }

    const existingTeam = await Team.findOne({ project: project._id });
    if (existingTeam) {
      return res.status(409).json({
        success: false,
        message: 'A team has already been created for this project.',
      });
    }

    const createdTeam = await Team.create({
      name: payload.name,
      description: payload.description,
      project: project._id,
      leader: req.user._id,
      members: [req.user._id],
      maxMembers: payload.maxMembers,
      status: payload.status,
    });

    const populatedTeam = await populateTeamQuery(Team.findById(createdTeam._id)).lean();

    return res.status(201).json({
      success: true,
      message: 'Team created successfully',
      data: populatedTeam,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A team has already been created for this project.',
      });
    }
    if (err.name === 'ValidationError') {
      const firstError = Object.values(err.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({ success: false, message: firstError });
    }
    console.error('Create Team Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to create team.',
    });
  }
};

/**
 * @desc    Fetch all available teams with optional search (team name / project title) and excludeOwn
 * @route   GET /api/teams
 * @access  Private
 */
const getAllTeams = async (req, res) => {
  try {
    const query = {};
    const { search, excludeOwn } = req.query;

    if (excludeOwn === 'true') {
      query.leader = { $ne: req.user._id };
      query.members = { $ne: req.user._id };
    }

    if (typeof search === 'string' && search.trim()) {
      const safePattern = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingProjectIds = await Project.find({
        title: safePattern,
      }).distinct('_id');

      query.$or = [
        { name: safePattern },
        { project: { $in: matchingProjectIds } },
      ];
    }

    const teams = await populateTeamQuery(Team.find(query).sort({ createdAt: -1 })).lean();

    return res.status(200).json({
      success: true,
      message:
        teams.length > 0 ? 'Teams fetched successfully' : 'No teams found yet',
      count: teams.length,
      data: teams,
    });
  } catch (err) {
    console.error('Get All Teams Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch teams.',
    });
  }
};

/**
 * @desc    Fetch teams where the logged-in student is leader or member
 * @route   GET /api/teams/my
 * @access  Private
 */
const getMyTeams = async (req, res) => {
  try {
    const teams = await populateTeamQuery(
      Team.find({
        $or: [{ leader: req.user._id }, { members: req.user._id }],
      }).sort({ createdAt: -1 })
    ).lean();

    return res.status(200).json({
      success: true,
      message:
        teams.length > 0
          ? 'Your teams fetched successfully'
          : 'You are not part of any team yet',
      count: teams.length,
      data: teams,
    });
  } catch (err) {
    console.error('Get My Teams Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch your teams.',
    });
  }
};

/**
 * @desc    Fetch a single team's details and populated members with safe public info
 * @route   GET /api/teams/:teamId/members
 * @access  Private
 */
const getTeamMembers = async (req, res) => {
  try {
    const { teamId } = req.params;
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid team ID format.',
      });
    }

    const team = await populateTeamQuery(Team.findById(teamId)).lean();
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Team members fetched successfully',
      data: {
        ...team,
        memberCount: Array.isArray(team.members) ? team.members.length : 0,
      },
    });
  } catch (err) {
    console.error('Get Team Members Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch team members.',
    });
  }
};

/**
 * @desc    Remove a member from a team (team leader only; leader cannot remove self)
 * @route   DELETE /api/teams/:teamId/members/:userId
 * @access  Private
 */
const removeTeamMember = async (req, res) => {
  try {
    const { teamId, userId } = req.params;
    if (!mongoose.isValidObjectId(teamId) || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid team ID or user ID format.',
      });
    }

    const updatedTeamId = await runWithOptionalTransaction(async (session) => {
      const sessionOpts = session ? { session } : {};
      const team = await Team.findById(teamId, null, sessionOpts);
      if (!team) {
        throw createHttpError(404, 'Team not found.');
      }

      if (team.leader.toString() !== req.user._id.toString()) {
        throw createHttpError(
          403,
          'Forbidden. Only the team leader can remove team members.'
        );
      }

      if (userId === team.leader.toString()) {
        throw createHttpError(
          400,
          'Team leaders cannot remove themselves from the team.'
        );
      }

      const isTargetMember = team.members.some(
        (memberId) => memberId.toString() === userId
      );
      if (!isTargetMember) {
        throw createHttpError(404, 'That student is not a member of this team.');
      }

      const updated = await Team.findOneAndUpdate(
        { _id: team._id, members: userId },
        { $pull: { members: userId } },
        { returnDocument: 'after', ...sessionOpts }
      );

      if (!updated) {
        throw createHttpError(404, 'That student is not a member of this team.');
      }

      if (updated.status === 'Full' && updated.members.length < updated.maxMembers) {
        updated.status = 'Open';
        await updated.save(sessionOpts);
      }

      return updated._id;
    });

    const populatedTeam = await populateTeamQuery(Team.findById(updatedTeamId)).lean();

    return res.status(200).json({
      success: true,
      message: 'Member removed from team successfully',
      data: {
        ...populatedTeam,
        memberCount: populatedTeam.members.length,
      },
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    console.error('Remove Team Member Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to remove team member.',
    });
  }
};

/**
 * @desc    Allow an ordinary member to leave a team (leaders cannot leave without transfer)
 * @route   DELETE /api/teams/:teamId/leave
 * @access  Private
 */
const leaveTeam = async (req, res) => {
  try {
    const { teamId } = req.params;
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid team ID format.',
      });
    }

    const updatedInfo = await runWithOptionalTransaction(async (session) => {
      const sessionOpts = session ? { session } : {};
      const team = await Team.findById(teamId, null, sessionOpts);
      if (!team) {
        throw createHttpError(404, 'Team not found.');
      }

      const currentUserId = req.user._id.toString();
      if (team.leader.toString() === currentUserId) {
        throw createHttpError(
          400,
          'Team leaders cannot leave the team while remaining leader.'
        );
      }

      const isMember = team.members.some(
        (memberId) => memberId.toString() === currentUserId
      );
      if (!isMember) {
        throw createHttpError(403, 'You are not a member of this team.');
      }

      const updated = await Team.findOneAndUpdate(
        { _id: team._id, members: req.user._id },
        { $pull: { members: req.user._id } },
        { returnDocument: 'after', ...sessionOpts }
      );

      if (!updated) {
        throw createHttpError(403, 'You are not a member of this team.');
      }

      if (updated.status === 'Full' && updated.members.length < updated.maxMembers) {
        updated.status = 'Open';
        await updated.save(sessionOpts);
      }

      return {
        teamId: updated._id,
        memberCount: updated.members.length,
        maxMembers: updated.maxMembers,
        status: updated.status,
      };
    });

    return res.status(200).json({
      success: true,
      message: 'You have left the team successfully',
      data: updatedInfo,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    console.error('Leave Team Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to leave team.',
    });
  }
};

/**
 * @desc    Update team name, description, or maximum capacity (leader only)
 * @route   PUT /api/teams/:teamId
 * @access  Private
 */
const updateTeamInfo = async (req, res) => {
  try {
    const { teamId } = req.params;
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid team ID format.',
      });
    }

    const { payload, error } = validateUpdateTeamPayload(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found.',
      });
    }

    if (team.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the team leader can update team information.',
      });
    }

    if (
      payload.maxMembers !== undefined &&
      payload.maxMembers < team.members.length
    ) {
      return res.status(400).json({
        success: false,
        message: `Maximum team size (${payload.maxMembers}) cannot be lower than current member count (${team.members.length}).`,
      });
    }

    Object.assign(team, payload);

    if (team.status === 'Full' && team.members.length < team.maxMembers) {
      team.status = 'Open';
    } else if (team.status === 'Open' && team.members.length >= team.maxMembers) {
      team.status = 'Full';
    }

    await team.save();

    const populatedTeam = await populateTeamQuery(Team.findById(team._id)).lean();

    return res.status(200).json({
      success: true,
      message: 'Team information updated successfully',
      data: {
        ...populatedTeam,
        memberCount: populatedTeam.members.length,
      },
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstError = Object.values(err.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({ success: false, message: firstError });
    }
    console.error('Update Team Info Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update team information.',
    });
  }
};

module.exports = {
  createTeam,
  getAllTeams,
  getMyTeams,
  getTeamMembers,
  removeTeamMember,
  leaveTeam,
  updateTeamInfo,
};
