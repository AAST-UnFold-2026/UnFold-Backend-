const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const taskCtrl = require('./task.controller');

// Static / Special routes first (highest priority)
router.get('/applied', protect, taskCtrl.getAppliedTasks);
router.get('/all-applications', protect, authorize('company', 'company_member'), taskCtrl.getCompanyApplications);
router.get('/admin', protect, authorize('admin'), taskCtrl.getAdminTasks);

// Main Resource routes
router.get('/', protect, taskCtrl.getTasks);
router.post('/', protect, authorize('company', 'company_member'), taskCtrl.createTask);

// Application status update (before :id routes to avoid conflicts)
router.patch('/applications/:id/status', protect, authorize('company', 'company_member'), taskCtrl.updateApplicationStatus);
router.patch('/applications/:id/submission-status', protect, authorize('company', 'company_member'), taskCtrl.updateSubmissionStatus);

// ID-based routes last (lowest priority)
router.get('/:id', protect, taskCtrl.getTaskById);
router.patch('/:id/status', protect, authorize('admin'), taskCtrl.updateTaskStatus);
router.patch('/:id', protect, authorize('admin', 'company', 'company_member'), taskCtrl.updateTask);
router.delete('/:id', protect, authorize('admin', 'company', 'company_member'), taskCtrl.deleteTask);
router.get('/:id/applications', protect, authorize('company', 'company_member'), taskCtrl.getTaskApplications);
router.post('/:id/apply', protect, authorize('student'), taskCtrl.applyToTask);
router.post('/:id/submit', protect, authorize('student'), taskCtrl.submitTask);
router.patch('/applications/:id/status', protect, authorize('company', 'company_member'), taskCtrl.updateApplicationStatus);
router.patch('/applications/:id/submit', protect, authorize('student'), taskCtrl.submitWork);
router.post('/applications/:id/ai-check', protect, authorize('company', 'company_member'), taskCtrl.checkAI);

module.exports = router;
