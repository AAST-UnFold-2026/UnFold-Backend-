const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const { protect, authorize } = require('../../middleware/auth');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/check-email', authController.checkEmail);
router.get('/me', protect, authController.getMe);
router.put('/update-password', protect, authController.updatePassword);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password/:token', authController.resetPassword);
router.post('/subscribe-newsletter', authController.subscribeNewsletter);
router.post('/logout', authController.logout);

// ── Admin self-profile ──
router.get('/admin/profile', protect, authorize('admin'), authController.getAdminProfile);
router.put('/admin/profile', protect, authorize('admin'), authController.updateAdminProfile);

module.exports = router;

