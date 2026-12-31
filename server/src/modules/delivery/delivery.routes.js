const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./delivery.service');

const router = express.Router();

router.post('/transactions/:id/delivery', requireAuth, requireRole('buyer', 'producer'), service.createDelivery);
router.get('/transactions/:id/delivery', requireAuth, requireRole('buyer', 'producer'), service.getDelivery);
router.patch('/transactions/:id/delivery/status', requireAuth, requireRole('producer'), service.updateDeliveryStatus);
router.post('/transactions/:id/delivery/confirm', requireAuth, requireRole('buyer'), service.confirmDelivery);

module.exports = router;
