const express = require('express');
const router = express.Router();
const ctrl = require('./agile.controller');
const { protect } = require('../../middleware/auth');

// Apply auth middleware to all agile routes
router.use(protect);

// Tasks
router.get('/', ctrl.getAllTasks);
router.get('/projects', ctrl.getProjects);
router.post('/projects', ctrl.createProject);
router.get('/projects/:projectId', ctrl.getProjectById);

// Sprints
router.get('/projects/:projectId/sprints', ctrl.getSprints);
router.post('/projects/:projectId/sprints', ctrl.createSprint);
router.patch('/sprints/:sprintId', ctrl.updateSprint);

// Epics
router.get('/projects/:projectId/epics', ctrl.getEpics);
router.post('/projects/:projectId/epics', ctrl.createEpic);

// Tasks
router.get('/projects/:projectId/tasks', ctrl.getTasks);
router.post('/projects/:projectId/tasks', ctrl.createTask);
router.patch('/tasks/:taskId', ctrl.updateTask);
router.delete('/tasks/:taskId', ctrl.deleteTask);
router.post('/tasks/:taskId/comments', ctrl.addTaskComment);

// Task Submission & Review Workflow
router.post('/tasks/:taskId/submit', ctrl.submitTaskWork);
router.post('/tasks/:taskId/review', ctrl.reviewTaskSubmission);

module.exports = router;
