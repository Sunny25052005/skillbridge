const express = require('express');
const {
  createProject,
  getAllProjects,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All project routes require an authenticated student JWT
router.use(protect);

// @route   GET /api/projects/my
// @desc    Fetch projects owned by the logged-in student (defined before /:id)
// @access  Private
router.get('/my', getMyProjects);

// @route   POST /api/projects
// @desc    Create a new project
// @access  Private
router.post('/', createProject);

// @route   GET /api/projects
// @desc    Fetch all student projects
// @access  Private
router.get('/', getAllProjects);

// @route   GET /api/projects/:id
// @desc    Fetch single project details by ID
// @access  Private
router.get('/:id', getProjectById);

// @route   PUT /api/projects/:id
// @desc    Update own project by ID
// @access  Private
router.put('/:id', updateProject);

// @route   DELETE /api/projects/:id
// @desc    Delete own project by ID
// @access  Private
router.delete('/:id', deleteProject);

module.exports = router;
