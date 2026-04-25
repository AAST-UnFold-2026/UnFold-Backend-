const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const ctrl = require('./team.controller');

// Public route for accepting invitations
router.post('/join', ctrl.acceptInvitation);

// Protected routes
router.get('/',       protect, ctrl.getTeam);
router.post('/invite', protect, authorize('company'), ctrl.inviteMember);
router.delete('/:id', protect, authorize('company'), ctrl.removeMember);

module.exports = router;
