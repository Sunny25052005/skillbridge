const mongoose = require('mongoose');

const VALID_TEAM_STATUSES = ['Open', 'Full', 'Closed'];

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Team name is required'],
      trim: true,
      minlength: [3, 'Team name must be at least 3 characters long'],
      maxlength: [80, 'Team name cannot exceed 80 characters'],
    },
    description: {
      type: String,
      required: [true, 'Team description is required'],
      trim: true,
      minlength: [10, 'Team description must be at least 10 characters long'],
      maxlength: [1000, 'Team description cannot exceed 1000 characters'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Related project is required'],
      unique: true,
    },
    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Team leader is required'],
    },
    members: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      ],
      default: [],
      validate: {
        validator(membersList) {
          return membersList.length <= this.maxMembers;
        },
        message: 'Team members cannot exceed maximum team size',
      },
    },
    maxMembers: {
      type: Number,
      required: [true, 'Maximum team size is required'],
      min: [2, 'Maximum team size must be at least 2'],
      max: [20, 'Maximum team size cannot exceed 20'],
      default: 4,
      validate: {
        validator: Number.isInteger,
        message: 'Maximum team size must be a whole number',
      },
    },
    status: {
      type: String,
      enum: {
        values: VALID_TEAM_STATUSES,
        message: 'Team status must be Open, Full, or Closed',
      },
      default: 'Open',
    },
  },
  {
    timestamps: true,
  }
);

// Automatically ensure the leader is included and remove duplicate member IDs
teamSchema.pre('validate', function ensureLeaderAndUniqueMembers() {
  const uniqueMembers = [];
  const seenIds = new Set();

  if (this.leader) {
    const leaderId = this.leader.toString();
    seenIds.add(leaderId);
    uniqueMembers.push(this.leader);
  }

  if (Array.isArray(this.members)) {
    for (const memberId of this.members) {
      if (!memberId) continue;
      const key = memberId.toString();
      if (!seenIds.has(key)) {
        seenIds.add(key);
        uniqueMembers.push(memberId);
      }
    }
  }

  this.members = uniqueMembers;
});

const Team = mongoose.model('Team', teamSchema);

module.exports = { Team, VALID_TEAM_STATUSES };
