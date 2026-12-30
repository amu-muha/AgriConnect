const express = require('express');
const service = require('./notifications.service');

const router = express.Router();
router.get('/', service.getNotifications);

module.exports = router;
