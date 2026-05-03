const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../../middleware/auth');
const adminCtrl = require('../controllers/admin.controller');
const dashCtrl = require('../controllers/admin-dashboard.controller');

router.get('/', protect, authorize('admin'), adminCtrl.listUsers);
// Dashboard route MUST be before /:id to avoid "dashboard" being parsed as a user ID
router.get('/dashboard', protect, authorize('admin'), dashCtrl.getDashboardStats);
router.get('/:id', protect, adminCtrl.getUser);
router.put('/:id', protect, adminCtrl.updateUser);

module.exports = router;
