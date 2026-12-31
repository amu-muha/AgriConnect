const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./offers.service');

const router = express.Router();
router.use(requireAuth);
router.get('/', service.getOffers);
router.post('/', requireRole('buyer'), service.createOffer);

module.exports = router;
