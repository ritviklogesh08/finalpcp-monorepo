const express = require('express');
const { body, validationResult } = require('express-validator');
const { nanoid } = require('nanoid');
const authMiddleware = require('../middleware/auth');
const Comment = require('../models/Comment');
const Issue = require('../models/Issue');
const User = require('../models/User');

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  [
    body('issueId').notEmpty().withMessage('Issue reference is required'),
    body('userId').notEmpty().withMessage('User reference is required'),
    body('message').notEmpty().withMessage('Message is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { issueId, userId, message } = req.body;
    const issue = await Issue.findOne({ issueId });
    if (!issue) return res.status(400).json({ message: 'Issue not found' });
    const user = await User.findOne({ userId });
    if (!user) return res.status(400).json({ message: 'User not found' });

    const comment = new Comment({
      commentId: `comment_${nanoid(8)}`,
      issueId,
      userId,
      message
    });

    await comment.save();
    res.status(201).json(comment);
  }
);

router.get('/', authMiddleware, async (req, res) => {
  const comments = await Comment.find();
  res.json(comments);
});

router.get('/:id', authMiddleware, async (req, res) => {
  const comment = await Comment.findOne({ commentId: req.params.id });
  if (!comment) return res.status(404).json({ message: 'Comment not found' });
  res.json(comment);
});

router.delete('/:id', authMiddleware, async (req, res) => {
  const comment = await Comment.findOneAndDelete({ commentId: req.params.id });
  if (!comment) return res.status(404).json({ message: 'Comment not found' });
  res.json({ message: 'Comment deleted' });
});

module.exports = router;
