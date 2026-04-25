const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const taskCtrl = require('./task.controller');

// Public routes (or student routes)
router.get('/', protect, taskCtrl.getTasks);
router.get('/applied', protect, taskCtrl.getAppliedTasks);
router.get('/:id', protect, taskCtrl.getTaskById);
router.post('/:id/apply', protect, authorize('student'), taskCtrl.applyToTask);

// Company only routes
router.post('/', protect, authorize('company'), taskCtrl.createTask);
router.delete('/:id', protect, authorize('company'), taskCtrl.deleteTask);

module.exports = router;
