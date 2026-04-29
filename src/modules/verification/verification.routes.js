const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const verificationCtrl = require('./verification.controller');

// ── Admin Only Routes ──
router.use(protect);
router.use(authorize('admin'));

router.get('/', verificationCtrl.getVerifications);
router.get('/stats', verificationCtrl.getVerificationStats);
router.patch('/:id/status', verificationCtrl.updateVerificationStatus);
router.patch('/:id/checklist', verificationCtrl.updateChecklistItem);

module.exports = router;
