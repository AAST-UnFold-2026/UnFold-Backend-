const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const ctrl = require('./message.controller');

router.use(protect);

// Conversations
router.get('/conversations', ctrl.getConversations);
router.post('/conversations', ctrl.createConversation);
router.patch('/conversations/:id', ctrl.updateConversation);

// Messages
router.get('/conversations/:id/messages', ctrl.getMessages);
router.post('/conversations/:id/messages', ctrl.sendMessage);
router.post('/conversations/:id/read', ctrl.markAsRead);

module.exports = router;
