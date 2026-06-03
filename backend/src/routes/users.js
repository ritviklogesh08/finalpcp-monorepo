const express = require('express');
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
  const users = await User.find().select('-password');
  res.json(users);
});

router.get('/:id', authMiddleware, async (req, res) => {
  const user = await User.findOne({ userId: req.params.id }).select('-password');
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.json(user);
});

module.exports = router;
