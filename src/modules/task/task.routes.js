const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const taskCtrl = require('./task.controller');

// Static / Special routes first
router.get('/applied', protect, taskCtrl.getAppliedTasks);
router.get('/all-applications', protect, authorize('company', 'company_member'), taskCtrl.getCompanyApplications);

// Admin-specific routes
router.get('/admin', protect, authorize('admin'), taskCtrl.getAdminTasks);
router.patch('/:id/status', protect, authorize('admin'), taskCtrl.updateTaskStatus);

// Main Resource routes
router.get('/', protect, taskCtrl.getTasks);
router.post('/', protect, authorize('company', 'company_member'), taskCtrl.createTask);

// ID-based routes last
router.get('/:id', protect, taskCtrl.getTaskById);
router.patch('/:id', protect, authorize('admin', 'company', 'company_member'), taskCtrl.updateTask);
router.delete('/:id', protect, authorize('admin', 'company', 'company_member'), taskCtrl.deleteTask);
router.get('/:id/applications', protect, authorize('company', 'company_member'), taskCtrl.getTaskApplications);
router.post('/:id/apply', protect, authorize('student'), taskCtrl.applyToTask);
router.patch('/applications/:id/status', protect, authorize('company', 'company_member'), taskCtrl.updateApplicationStatus);
router.patch('/applications/:id/submit', protect, authorize('student'), taskCtrl.submitWork);
router.post('/applications/:id/ai-check', protect, authorize('company', 'company_member'), taskCtrl.checkAI);

module.exports = router;
