const express = require('express');
const { body, validationResult } = require('express-validator');
const { nanoid } = require('nanoid');
const authMiddleware = require('../middleware/auth');
const Project = require('../models/Project');
const User = require('../models/User');

const router = express.Router();

const validateMembers = async (members) => {
  if (!Array.isArray(members)) return false;
  const count = await User.countDocuments({ userId: { $in: members } });
  return count === members.length;
};

router.post(
  '/',
  authMiddleware,
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('owner').notEmpty().withMessage('Owner is required'),
    body('status').optional().isIn(['active', 'completed', 'archived']).withMessage('Invalid status')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, owner, members = [], status = 'active', startDate } = req.body;
    const ownerExists = await User.findOne({ userId: owner });
    if (!ownerExists) {
      return res.status(400).json({ message: 'Owner user not found' });
    }

    if (!(await validateMembers(members))) {
      return res.status(400).json({ message: 'One or more project members are invalid' });
    }

    const project = new Project({
      projectId: `project_${nanoid(8)}`,
      title,
      description,
      owner,
      members,
      status,
      startDate: startDate ? new Date(startDate) : undefined
    });

    await project.save();
    res.status(201).json(project);
  }
);

router.get('/', authMiddleware, async (req, res) => {
  const { status, owner, search, page = 1, limit = 20 } = req.query;
  const query = {};

  if (status) query.status = status;
  if (owner) query.owner = owner;
  if (search) query.title = { $regex: search, $options: 'i' };

  const projects = await Project.find(query)
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json(projects);
});

router.get('/:id', authMiddleware, async (req, res) => {
  const project = await Project.findOne({ projectId: req.params.id });
  if (!project) return res.status(404).json({ message: 'Project not found' });
  res.json(project);
});

router.patch('/:id', authMiddleware, async (req, res) => {
  const { title, description, owner, members, status, startDate } = req.body;
  const project = await Project.findOne({ projectId: req.params.id });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  if (owner && !(await User.exists({ userId: owner }))) {
    return res.status(400).json({ message: 'Owner user not found' });
  }

  if (members && !(await validateMembers(members))) {
    return res.status(400).json({ message: 'One or more project members are invalid' });
  }

  if (title) project.title = title;
  if (description) project.description = description;
  if (owner) project.owner = owner;
  if (members) project.members = members;
  if (status) project.status = status;
  if (startDate) project.startDate = new Date(startDate);

  await project.save();
  res.json(project);
});

router.delete('/:id', authMiddleware, async (req, res) => {
  const project = await Project.findOneAndDelete({ projectId: req.params.id });
  if (!project) return res.status(404).json({ message: 'Project not found' });
  res.json({ message: 'Project deleted' });
});

module.exports = router;
