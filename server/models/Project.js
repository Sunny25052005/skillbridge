const mongoose = require('mongoose');

const VALID_PROJECT_STATUSES = ['Planning', 'In Progress', 'Completed'];

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      minlength: [3, 'Project title must be at least 3 characters long'],
      maxlength: [100, 'Project title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      minlength: [10, 'Project description must be at least 10 characters long'],
      maxlength: [2000, 'Project description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Project category is required'],
      trim: true,
      maxlength: [60, 'Project category cannot exceed 60 characters'],
    },
    techStack: {
      type: [String],
      default: [],
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project owner is required'],
    },
    status: {
      type: String,
      enum: {
        values: VALID_PROJECT_STATUSES,
        message: 'Status must be Planning, In Progress, or Completed',
      },
      default: 'Planning',
    },
  },
  {
    timestamps: true,
  }
);

const Project = mongoose.model('Project', projectSchema);

module.exports = { Project, VALID_PROJECT_STATUSES };
