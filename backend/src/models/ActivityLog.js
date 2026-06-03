const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  issueId: {
    type: String,
    required: true
  },
  userId: {
    type: String,
    required: true
  },
  action: {
    type: String,
    required: true
  },
  previousStatus: {
    type: String
  },
  newStatus: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
