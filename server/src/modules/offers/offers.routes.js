const express = require('express');
const controller = require('./offers.controller');

const router = express.Router();

router.get('/', controller.getOffers);
router.post('/', controller.createOffer);

module.exports = router;
