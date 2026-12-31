const express = require('express');
const service = require('./ussd.service');

const router = express.Router();

router.post('/ussd', service.handleUssd);

module.exports = router;
