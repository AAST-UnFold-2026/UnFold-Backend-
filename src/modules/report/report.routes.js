const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const reportCtrl = require('./report.controller');

// ── Admin Only Routes ──
router.get('/', protect, authorize('admin'), reportCtrl.getReports);
router.get('/stats', protect, authorize('admin'), reportCtrl.getReportStats);
router.get('/:id', protect, authorize('admin'), reportCtrl.getReportById);
router.patch('/:id', protect, authorize('admin'), reportCtrl.updateReport);

// ── Authenticated User Routes ──
router.post('/', protect, reportCtrl.createReport);
router.post('/:id/messages', protect, reportCtrl.addConversationMessage);

module.exports = router;
