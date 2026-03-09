const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../../middleware/auth');
const adminCtrl = require('../controllers/admin.controller');

router.get('/', protect, authorize('admin'), adminCtrl.listUsers);
router.get('/:id', protect, adminCtrl.getUser);
router.put('/:id', protect, adminCtrl.updateUser);

module.exports = router;
