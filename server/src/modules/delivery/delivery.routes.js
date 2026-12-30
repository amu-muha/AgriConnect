const express = require('express');
const service = require('./delivery.service');

const router = express.Router();
router.get('/', service.getDeliveries);
router.post('/', service.scheduleDelivery);

module.exports = router;
