const express = require('express');
const controller = require('./prices.controller');

const router = express.Router();

router.get('/', controller.getPrices);

module.exports = router;
