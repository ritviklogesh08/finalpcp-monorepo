const express = require('express');
const { body, validationResult } = require('express-validator');
const { nanoid } = require('nanoid');
const authMiddleware = require('../middleware/auth');
const Issue = require('../models/Issue');
const Project = require('../models/Project');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

const router = express.Router();

const validStatuses = ['open', 'in-progress', 'testing', 'resolved', 'closed'];
const validPriority = ['low', 'medium', 'high', 'critical'];
const validSeverity = ['low', 'medium', 'high', 'critical'];

router.post(
  '/',
  authMiddleware,
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('projectId').notEmpty().withMessage('Project reference is required'),
    body('reportedBy').notEmpty().withMessage('Reporter is required'),
    body('priority').optional().isIn(validPriority).withMessage('Invalid priority'),
    body('severity').optional().isIn(validSeverity).withMessage('Invalid severity'),
    body('status').optional().isIn(validStatuses).withMessage('Invalid status')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { title, description, projectId, assignedTo, reportedBy, priority = 'medium', severity = 'medium', status = 'open', dueDate } = req.body;

    const project = await Project.findOne({ projectId });
    if (!project) return res.status(400).json({ message: 'Project reference is invalid' });

    const reporter = await User.findOne({ userId: reportedBy });
    if (!reporter) return res.status(400).json({ message: 'ReportedBy user is invalid' });

    if (assignedTo && !(await User.exists({ userId: assignedTo }))) {
      return res.status(400).json({ message: 'Assigned user is invalid' });
    }

    const duplicate = await Issue.findOne({ projectId, title });
    if (duplicate) return res.status(409).json({ message: 'Issue title already exists within project' });

    const issue = new Issue({
      issueId: `issue_${nanoid(8)}`,
      title,
      description,
      projectId,
      assignedTo,
      reportedBy,
      priority,
      severity,
      status,
      dueDate: dueDate ? new Date(dueDate) : undefined
    });

    await issue.save();
    res.status(201).json(issue);
  }
);

router.get('/', authMiddleware, async (req, res) => {
  const { priority, status, severity, page = 1, limit = 20, search } = req.query;
  const query = {};

  if (priority) query.priority = priority;
  if (status) query.status = status;
  if (severity) query.severity = severity;
  if (search) query.$or = [{ title: { $regex: search, $options: 'i' } }, { description: { $regex: search, $options: 'i' } }];

  const issues = await Issue.find(query)
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json(issues);
});

router.get('/:id', authMiddleware, async (req, res) => {
  const issue = await Issue.findOne({ issueId: req.params.id });
  if (!issue) return res.status(404).json({ message: 'Issue not found' });
  res.json(issue);
});

router.patch('/:id', authMiddleware, async (req, res) => {
  const issue = await Issue.findOne({ issueId: req.params.id });
  if (!issue) return res.status(404).json({ message: 'Issue not found' });

  const { title, description, priority, severity, status, dueDate, assignedTo } = req.body;

  if (issue.status === 'resolved' && status && status === 'resolved') {
    return res.status(400).json({ message: 'Resolved issues cannot be edited directly' });
  }

  if (title && title !== issue.title) {
    const duplicate = await Issue.findOne({ projectId: issue.projectId, title });
    if (duplicate) return res.status(409).json({ message: 'Duplicate issue title within project is not allowed' });
    issue.title = title;
  }

  if (description) issue.description = description;
  if (priority) {
    if (!validPriority.includes(priority)) return res.status(400).json({ message: 'Invalid priority' });
    issue.priority = priority;
  }
  if (severity) {
    if (!validSeverity.includes(severity)) return res.status(400).json({ message: 'Invalid severity' });
    issue.severity = severity;
  }
  if (dueDate) issue.dueDate = new Date(dueDate);
  if (assignedTo) {
    if (issue.status === 'closed') return res.status(400).json({ message: 'Closed issues cannot be reassigned' });
    if (!(await User.exists({ userId: assignedTo }))) return res.status(400).json({ message: 'Assigned user is invalid' });
    issue.assignedTo = assignedTo;
  }
  if (status) {
    if (!validStatuses.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    if (issue.status === 'closed' && status !== 'closed') {
      return res.status(400).json({ message: 'Closed issues cannot move back without reopen action' });
    }
    issue.status = status;
  }

  await issue.save();
  res.json(issue);
});

router.delete('/:id', authMiddleware, async (req, res) => {
  const issue = await Issue.findOneAndDelete({ issueId: req.params.id });
  if (!issue) return res.status(404).json({ message: 'Issue not found' });
  res.json({ message: 'Issue deleted' });
});

router.patch('/:id/assign', authMiddleware, async (req, res) => {
  if (!['admin', 'manager'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only admin or manager can assign issues' });
  }

  const issue = await Issue.findOne({ issueId: req.params.id });
  if (!issue) return res.status(404).json({ message: 'Issue not found' });
  if (issue.status === 'closed') return res.status(400).json({ message: 'Closed issues cannot be reassigned' });

  const { assignedTo } = req.body;
  if (!assignedTo || !(await User.exists({ userId: assignedTo }))) {
    return res.status(400).json({ message: 'Assigned user must be valid' });
  }

  issue.assignedTo = assignedTo;
  await issue.save();
  res.json(issue);
});

router.patch('/:id/status', authMiddleware, async (req, res) => {
  const issue = await Issue.findOne({ issueId: req.params.id });
  if (!issue) return res.status(404).json({ message: 'Issue not found' });

  const { status } = req.body;
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid status value' });
  }

  if (issue.status === 'closed' && status !== 'closed') {
    return res.status(400).json({ message: 'Closed issues cannot move back without reopen' });
  }

  if (status === 'closed' && req.user.role === 'tester') {
    return res.status(403).json({ message: 'Testers cannot close issues directly' });
  }

  if (status === 'testing' && req.user.role !== 'developer') {
    return res.status(403).json({ message: 'Only assigned developer can move issue to testing' });
  }

  if (status === 'testing' && issue.assignedTo !== req.user.userId) {
    return res.status(403).json({ message: 'Only the assigned developer can move this issue to testing' });
  }

  const previousStatus = issue.status;
  issue.status = status;
  await issue.save();

  const activity = new ActivityLog({
    issueId: issue.issueId,
    userId: req.user.userId,
    action: 'status-change',
    previousStatus,
    newStatus: status
  });
  await activity.save();

  res.json(issue);
});

module.exports = router;
