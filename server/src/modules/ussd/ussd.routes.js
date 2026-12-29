const express = require('express');
const controller = require('./ussd.controller');

const router = express.Router();

router.post('/', controller.handleSession);

module.exports = router;
