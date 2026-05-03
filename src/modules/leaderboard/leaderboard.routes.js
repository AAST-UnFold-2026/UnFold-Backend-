const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const { getLeaderboard } = require('./leaderboard.controller');
router.get('/', protect, getLeaderboard);
module.exports = router;
