const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const ctrl = require('./project.controller');

router.get('/', protect, ctrl.list);
router.post('/', protect, ctrl.create);
router.get('/:id', protect, ctrl.get);
router.put('/:id', protect, ctrl.update);
router.delete('/:id', protect, ctrl.remove);

module.exports = router;
