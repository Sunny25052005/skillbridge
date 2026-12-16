const mongoose = require('mongoose');
const { Project, VALID_PROJECT_STATUSES } = require('../models/Project');
const { normalizeStringArray } = require('../utils/stringArray');

const PUBLIC_OWNER_FIELDS =
  'name college department graduationYear bio profileImage skills experienceLevel availability github linkedin';

const ALLOWED_PROJECT_FIELDS = new Set([
  'title',
  'description',
  'category',
  'techStack',
  'requiredSkills',
  'status',
]);

const PROTECTED_PROJECT_FIELDS = new Set([
  '_id',
  'id',
  'owner',
  'createdAt',
  'updatedAt',
]);

/**
 * Validates and extracts allowlisted project fields for creation or updates.
 */
const validateAndBuildProjectPayload = (body, { isCreate }) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  for (const key of Object.keys(body)) {
    if (PROTECTED_PROJECT_FIELDS.has(key)) {
      return { error: `Field '${key}' is protected and cannot be set or modified.` };
    }
    if (!ALLOWED_PROJECT_FIELDS.has(key)) {
      return { error: `Unexpected field '${key}' is not allowed.` };
    }
  }

  const payload = {};

  if (isCreate || body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      return { error: 'Project title is required.' };
    }
    const title = body.title.trim();
    if (title.length < 3 || title.length > 100) {
      return { error: 'Project title must be between 3 and 100 characters.' };
    }
    payload.title = title;
  }

  if (isCreate || body.description !== undefined) {
    if (typeof body.description !== 'string' || !body.description.trim()) {
      return { error: 'Project description is required.' };
    }
    const description = body.description.trim();
    if (description.length < 10 || description.length > 2000) {
      return { error: 'Project description must be between 10 and 2000 characters.' };
    }
    payload.description = description;
  }

  if (isCreate || body.category !== undefined) {
    if (typeof body.category !== 'string' || !body.category.trim()) {
      return { error: 'Project category is required.' };
    }
    const category = body.category.trim();
    if (category.length > 60) {
      return { error: 'Project category cannot exceed 60 characters.' };
    }
    payload.category = category;
  }

  if (body.techStack !== undefined) {
    const parsedTech = normalizeStringArray(body.techStack, 'techStack', 'technology');
    if (parsedTech.error) return { error: parsedTech.error };
    payload.techStack = parsedTech.value;
  }

  if (body.requiredSkills !== undefined) {
    const parsedSkills = normalizeStringArray(
      body.requiredSkills,
      'requiredSkills',
      'required skill'
    );
    if (parsedSkills.error) return { error: parsedSkills.error };
    payload.requiredSkills = parsedSkills.value;
  }

  if (body.status !== undefined) {
    if (
      typeof body.status !== 'string' ||
      !VALID_PROJECT_STATUSES.includes(body.status.trim())
    ) {
      return {
        error: `Status must be one of: ${VALID_PROJECT_STATUSES.join(', ')}.`,
      };
    }
    payload.status = body.status.trim();
  }

  if (!isCreate && Object.keys(payload).length === 0) {
    return { error: 'Please provide at least one project field to update.' };
  }

  return { payload };
};

/**
 * @desc    Create a new project (owner is always derived from req.user._id)
 * @route   POST /api/projects
 * @access  Private
 */
const createProject = async (req, res) => {
  try {
    const { payload, error } = validateAndBuildProjectPayload(req.body, {
      isCreate: true,
    });

    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const createdProject = await Project.create({
      ...payload,
      owner: req.user._id,
    });

    const populatedProject = await Project.findById(createdProject._id)
      .populate('owner', PUBLIC_OWNER_FIELDS)
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: populatedProject,
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstError = Object.values(err.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({ success: false, message: firstError });
    }
    console.error('Create Project Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to create project.',
    });
  }
};

/**
 * @desc    Get all available projects
 * @route   GET /api/projects
 * @access  Private
 */
const getAllProjects = async (req, res) => {
  try {
    const projects = await Project.find()
      .populate('owner', PUBLIC_OWNER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message:
        projects.length > 0
          ? 'Projects fetched successfully'
          : 'No projects found yet',
      count: projects.length,
      data: projects,
    });
  } catch (err) {
    console.error('Get All Projects Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch projects.',
    });
  }
};

/**
 * @desc    Get projects created by the currently logged-in student
 * @route   GET /api/projects/my
 * @access  Private
 */
const getMyProjects = async (req, res) => {
  try {
    const projects = await Project.find({ owner: req.user._id })
      .populate('owner', PUBLIC_OWNER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message:
        projects.length > 0
          ? 'Your projects fetched successfully'
          : 'You have not created any projects yet',
      count: projects.length,
      data: projects,
    });
  } catch (err) {
    console.error('Get My Projects Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch your projects.',
    });
  }
};

/**
 * @desc    Get a single project by ID
 * @route   GET /api/projects/:id
 * @access  Private
 */
const getProjectById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format.',
      });
    }

    const project = await Project.findById(req.params.id)
      .populate('owner', PUBLIC_OWNER_FIELDS)
      .lean();

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Project fetched successfully',
      data: project,
    });
  } catch (err) {
    console.error('Get Project By ID Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch project details.',
    });
  }
};

/**
 * @desc    Update an existing project (owner only)
 * @route   PUT /api/projects/:id
 * @access  Private
 */
const updateProject = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format.',
      });
    }

    const { payload, error } = validateAndBuildProjectPayload(req.body, {
      isCreate: false,
    });
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only update your own projects.',
      });
    }

    Object.assign(project, payload);
    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate('owner', PUBLIC_OWNER_FIELDS)
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      data: updatedProject,
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstError = Object.values(err.errors)[0]?.message || 'Validation failed.';
      return res.status(400).json({ success: false, message: firstError });
    }
    console.error('Update Project Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update project.',
    });
  }
};

/**
 * @desc    Delete a project (owner only)
 * @route   DELETE /api/projects/:id
 * @access  Private
 */
const deleteProject = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project ID format.',
      });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only delete your own projects.',
      });
    }

    await project.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (err) {
    console.error('Delete Project Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete project.',
    });
  }
};

module.exports = {
  createProject,
  getAllProjects,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
