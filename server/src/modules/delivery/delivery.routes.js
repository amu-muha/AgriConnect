const express = require('express');
const controller = require('./delivery.controller');

const router = express.Router();

router.get('/', controller.getDeliveries);
router.post('/', controller.scheduleDelivery);

module.exports = router;
