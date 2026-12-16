const mongoose = require('mongoose');
const { Project } = require('../models/Project');
const { Team, VALID_TEAM_STATUSES } = require('../models/Team');

const PUBLIC_TEAM_USER_FIELDS =
  'name college department graduationYear profileImage skills experienceLevel';
const PUBLIC_TEAM_PROJECT_FIELDS = 'title category status owner';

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
 * @desc    Fetch all available teams with safe project, leader, and member details
 * @route   GET /api/teams
 * @access  Private
 */
const getAllTeams = async (req, res) => {
  try {
    const teams = await populateTeamQuery(Team.find().sort({ createdAt: -1 })).lean();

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

module.exports = {
  createTeam,
  getAllTeams,
  getMyTeams,
};
