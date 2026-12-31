const express = require('express');
const { requireAuth } = require('../../middleware/auth');
const service = require('./notifications.service');

const router = express.Router();

router.get('/notifications', requireAuth, service.getNotifications);
router.patch('/notifications/:id/read', requireAuth, service.markRead);

module.exports = router;
