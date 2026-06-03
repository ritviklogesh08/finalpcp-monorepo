const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const authMiddleware = require('../middleware/auth');
const { nanoid } = require('nanoid');
const User = require('../models/User');
const Project = require('../models/Project');
const Issue = require('../models/Issue');

const router = express.Router();

const validateUser = (record) => {
  return record.name && record.email && record.role;
};

const validateProject = (record) => {
  return record.title && record.owner;
};

const validateIssue = (record) => {
  return record.title && (record.projectId || record.projectTitle) && record.reportedBy;
};

router.post('/', authMiddleware, async (req, res) => {
  const filePath = path.join(__dirname, '../data/external-data.json');
  const raw = await fs.readFile(filePath, 'utf8');
  const data = JSON.parse(raw);

  const summary = { totalFetched: 0, inserted: 0, duplicates: 0, rejected: 0 };
  const emailToUserId = {};
  const titleToProjectId = {};

  const users = Array.isArray(data.users) ? data.users : [];
  const projects = Array.isArray(data.projects) ? data.projects : [];
  const issues = Array.isArray(data.issues) ? data.issues : [];

  summary.totalFetched = users.length + projects.length + issues.length;

  for (const userData of users) {
    if (!validateUser(userData)) {
      summary.rejected += 1;
      continue;
    }
    const exists = await User.exists({ email: userData.email });
    if (exists) {
      summary.duplicates += 1;
      continue;
    }
    const user = new User({
      userId: `user_${nanoid(8)}`,
      name: userData.name,
      email: userData.email,
      password: userData.password || 'changeMe123',
      role: userData.role,
      department: userData.department || 'General',
      status: userData.status || 'active'
    });
    await user.save();
    emailToUserId[user.email] = user.userId;
    summary.inserted += 1;
  }

  for (const projectData of projects) {
    if (!validateProject(projectData)) {
      summary.rejected += 1;
      continue;
    }

    const ownerId = projectData.owner.includes('@') ? emailToUserId[projectData.owner] : projectData.owner;
    if (!ownerId || !(await User.exists({ userId: ownerId }))) {
      summary.rejected += 1;
      continue;
    }

    const memberIds = Array.isArray(projectData.members)
      ? projectData.members.map((member) => (member.includes('@') ? emailToUserId[member] : member)).filter(Boolean)
      : [];

    const exists = await Project.exists({ title: projectData.title, owner: ownerId });
    if (exists) {
      summary.duplicates += 1;
      continue;
    }

    const project = new Project({
      projectId: `project_${nanoid(8)}`,
      title: projectData.title,
      description: projectData.description || '',
      owner: ownerId,
      members: memberIds,
      status: projectData.status || 'active',
      startDate: projectData.startDate ? new Date(projectData.startDate) : undefined
    });
    await project.save();
    titleToProjectId[project.title] = project.projectId;
    summary.inserted += 1;
  }

  for (const issueData of issues) {
    if (!validateIssue(issueData)) {
      summary.rejected += 1;
      continue;
    }

    const projectId = issueData.projectId || titleToProjectId[issueData.projectTitle];
    if (!projectId || !(await Project.exists({ projectId }))) {
      summary.rejected += 1;
      continue;
    }

    const reporterId = issueData.reportedBy.includes('@') ? emailToUserId[issueData.reportedBy] : issueData.reportedBy;
    if (!reporterId || !(await User.exists({ userId: reporterId }))) {
      summary.rejected += 1;
      continue;
    }

    const assignedToId = issueData.assignedTo
      ? issueData.assignedTo.includes('@')
        ? emailToUserId[issueData.assignedTo]
        : issueData.assignedTo
      : undefined;

    const duplicate = await Issue.exists({ projectId, title: issueData.title });
    if (duplicate) {
      summary.duplicates += 1;
      continue;
    }

    const issue = new Issue({
      issueId: `issue_${nanoid(8)}`,
      title: issueData.title,
      description: issueData.description || '',
      projectId,
      assignedTo: assignedToId,
      reportedBy: reporterId,
      priority: issueData.priority || 'medium',
      severity: issueData.severity || 'medium',
      status: issueData.status || 'open',
      dueDate: issueData.dueDate ? new Date(issueData.dueDate) : undefined
    });
    await issue.save();
    summary.inserted += 1;
  }

  res.json(summary);
});

module.exports = router;
