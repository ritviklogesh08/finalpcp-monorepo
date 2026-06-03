const express = require('express');
const authMiddleware = require('../middleware/auth');
const Issue = require('../models/Issue');
const Project = require('../models/Project');
const ActivityLog = require('../models/ActivityLog');

const router = express.Router();

router.get('/issues', authMiddleware, async (req, res) => {
  const totalIssues = await Issue.countDocuments();
  const openIssues = await Issue.countDocuments({ status: 'open' });
  const resolvedIssues = await Issue.countDocuments({ status: 'resolved' });
  const closedIssues = await Issue.countDocuments({ status: 'closed' });
  res.json({ totalIssues, openIssues, resolvedIssues, closedIssues });
});

router.get('/projects', authMiddleware, async (req, res) => {
  const projectCounts = await Issue.aggregate([
    { $group: { _id: '$projectId', issueCount: { $sum: 1 } } }
  ]);
  const activeProjectCount = await Project.countDocuments({ status: 'active' });
  const closedProjectCount = await Project.countDocuments({ status: 'completed' });
  res.json({ projectCounts, activeProjectCount, closedProjectCount });
});

router.get('/developers', authMiddleware, async (req, res) => {
  const resolvedPerDeveloper = await Issue.aggregate([
    { $match: { status: 'resolved', assignedTo: { $exists: true, $ne: null } } },
    { $group: { _id: '$assignedTo', resolvedIssues: { $sum: 1 } } }
  ]);

  const resolutionLog = await ActivityLog.aggregate([
    { $match: { action: 'status-change', newStatus: 'resolved' } },
    { $lookup: { from: 'issues', localField: 'issueId', foreignField: 'issueId', as: 'issue' } },
    { $unwind: '$issue' },
    { $project: { userId: 1, issueCreatedAt: '$issue.createdAt', resolvedAt: '$timestamp' } },
    { $project: { userId: 1, resolutionTimeMs: { $subtract: ['$resolvedAt', '$issueCreatedAt'] } } },
    { $group: { _id: '$userId', averageResolutionMs: { $avg: '$resolutionTimeMs' }, resolvedCount: { $sum: 1 } } }
  ]);

  const developers = resolvedPerDeveloper.map((dev) => {
    const metric = resolutionLog.find((item) => item._id === dev._id) || {};
    return {
      developerId: dev._id,
      resolvedIssues: dev.resolvedIssues,
      averageResolutionTimeMs: metric.averageResolutionMs || 0,
      highestResolvedIssueCount: dev.resolvedIssues
    };
  });

  res.json({ developers });
});

module.exports = router;
