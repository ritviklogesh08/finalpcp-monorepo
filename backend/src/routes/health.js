const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Project = require('../models/Project');
const Issue = require('../models/Issue');
const Comment = require('../models/Comment');

const router = express.Router();

router.get('/', async (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  const userCount = await User.countDocuments();
  const projectCount = await Project.countDocuments();
  const issueCount = await Issue.countDocuments();
  const commentCount = await Comment.countDocuments();

  res.json({
    success: true,
    database: isConnected ? 'connected' : 'disconnected',
    documentCount: userCount + projectCount + issueCount + commentCount,
    counts: { users: userCount, projects: projectCount, issues: issueCount, comments: commentCount }
  });
});

module.exports = router;
