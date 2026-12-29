const express = require('express');
const controller = require('./notifications.controller');

const router = express.Router();

router.get('/', controller.getNotifications);

module.exports = router;
