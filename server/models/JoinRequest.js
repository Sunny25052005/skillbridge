const mongoose = require('mongoose');

const VALID_JOIN_REQUEST_STATUSES = [
  'Pending',
  'Accepted',
  'Rejected',
  'Cancelled',
];

const joinRequestSchema = new mongoose.Schema(
  {
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Target team is required'],
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requester is required'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Joining message cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: VALID_JOIN_REQUEST_STATUSES,
        message: 'Status must be Pending, Accepted, Rejected, or Cancelled',
      },
      default: 'Pending',
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate Pending requests for the same student and team,
// while still allowing historical Accepted/Rejected/Cancelled records.
joinRequestSchema.index(
  { team: 1, requester: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'Pending' },
  }
);

const JoinRequest = mongoose.model('JoinRequest', joinRequestSchema);

module.exports = { JoinRequest, VALID_JOIN_REQUEST_STATUSES };
