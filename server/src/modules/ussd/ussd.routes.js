const express = require('express');
const service = require('./ussd.service');

const router = express.Router();
router.post('/', service.handleSession);

module.exports = router;
