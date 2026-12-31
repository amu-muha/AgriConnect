const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./prices.service');

const router = express.Router();

router.get('/prices', service.getCurrentPrices);
router.get('/prices/history', service.getPriceHistory);
router.post('/admin/prices', requireAuth, requireRole('admin'), service.createPrice);
router.patch('/admin/prices/:id', requireAuth, requireRole('admin'), service.updatePrice);

module.exports = router;
