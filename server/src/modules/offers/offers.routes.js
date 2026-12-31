const express = require('express');
const { requireAuth } = require('../../middleware/auth');
const service = require('./offers.service');

const router = express.Router();
router.use(requireAuth);
router.get('/', service.getOffers);
router.post('/', service.createOffer);

module.exports = router;
