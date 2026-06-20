const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const contactCtrl = require('./contact.controller');

// ── Public Route ──
router.post('/', contactCtrl.submitContact);

// ── Admin Only Routes ──
router.get('/', protect, authorize('admin'), contactCtrl.getContacts);
router.patch('/:id', protect, authorize('admin'), contactCtrl.updateContact);

module.exports = router;
