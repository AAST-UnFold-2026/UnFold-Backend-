const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const ctrl = require('./content.controller');

// ── Posts ──
router.get('/posts', protect, ctrl.getPosts);
router.post('/posts', protect, authorize('company'), ctrl.createPost);
router.delete('/posts/:id', protect, authorize('company'), ctrl.deletePost);

// ── Events ──
router.get('/events', protect, ctrl.getEvents);
router.post('/events', protect, authorize('company'), ctrl.createEvent);
router.delete('/events/:id', protect, authorize('company'), ctrl.deleteEvent);

// ── Newsletters ──
router.get('/newsletters', protect, ctrl.getNewsletters);
router.post('/newsletters', protect, authorize('company'), ctrl.createNewsletter);
router.delete('/newsletters/:id', protect, authorize('company'), ctrl.deleteNewsletter);

module.exports = router;
