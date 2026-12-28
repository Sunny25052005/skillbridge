const mongoose = require('mongoose');

const VALID_COLLABORATION_STATUSES = [
  'Pending',
  'Accepted',
  'Rejected',
  'Cancelled',
];

const collaborationRequestSchema = new mongoose.Schema(
  {
    senderTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Sending team is required'],
    },
    receiverTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Receiving team is required'],
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Request sender is required'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Collaboration message cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: VALID_COLLABORATION_STATUSES,
        message: 'Status must be Pending, Accepted, Rejected, or Cancelled',
      },
      default: 'Pending',
    },
    // Internal canonical team-pair key (sorted ObjectIds) to enforce pair uniqueness
    teamPairKey: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

collaborationRequestSchema.pre('validate', function validateTeamPair() {
  if (this.senderTeam && this.receiverTeam) {
    const senderId = this.senderTeam.toString();
    const receiverId = this.receiverTeam.toString();

    if (senderId === receiverId) {
      this.invalidate(
        'receiverTeam',
        'A team cannot send a collaboration request to itself.'
      );
      return;
    }

    this.teamPairKey = [senderId, receiverId].sort().join(':');
  }
});

// Prevent duplicate active (Pending or Accepted) collaborations between two teams
// in either direction, while allowing historical Rejected/Cancelled records.
collaborationRequestSchema.index(
  { teamPairKey: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['Pending', 'Accepted'] } },
  }
);

const CollaborationRequest = mongoose.model(
  'CollaborationRequest',
  collaborationRequestSchema
);

module.exports = { CollaborationRequest, VALID_COLLABORATION_STATUSES };
