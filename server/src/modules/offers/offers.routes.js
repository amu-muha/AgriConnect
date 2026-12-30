const express = require('express');
const service = require('./offers.service');

const router = express.Router();
router.get('/', service.getOffers);
router.post('/', service.createOffer);

module.exports = router;
