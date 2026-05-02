const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const aiCtrl = require('./ai.controller');

// POST /api/ai/check — any authenticated user
router.post('/check', protect, aiCtrl.checkAI);

module.exports = router;
