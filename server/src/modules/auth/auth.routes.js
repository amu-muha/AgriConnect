const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./auth.service');

const router = express.Router();

router.post('/auth/register', service.register);
router.post('/auth/login', service.login);
router.post('/auth/logout', requireAuth, service.logout);
router.post('/auth/forgot-password', service.forgotPassword);
router.post('/auth/reset-password', service.resetPassword);
router.get('/users/me', requireAuth, service.getMe);
router.patch('/users/me', requireAuth, service.updateMe);
router.put('/users/me/pin', requireAuth, service.setPin);
router.get('/admin/users', requireAuth, requireRole('admin'), service.listUsers);
router.patch('/admin/users/:id/status', requireAuth, requireRole('admin'), service.setUserStatus);

module.exports = router;
