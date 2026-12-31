const express = require('express');
const { requireAuth } = require('../../middleware/auth');
const service = require('./delivery.service');

const router = express.Router();
router.use(requireAuth);
router.get('/', service.getDeliveries);
router.post('/', service.scheduleDelivery);

module.exports = router;
