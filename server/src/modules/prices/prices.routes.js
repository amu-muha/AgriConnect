const express = require('express');
const service = require('./prices.service');

const router = express.Router();
router.get('/', service.getPrices);

module.exports = router;
