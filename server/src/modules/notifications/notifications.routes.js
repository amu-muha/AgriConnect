const express = require('express');
const { requireAuth } = require('../../middleware/auth');
const service = require('./notifications.service');

const router = express.Router();
router.use(requireAuth);
router.get('/', service.getNotifications);

module.exports = router;
