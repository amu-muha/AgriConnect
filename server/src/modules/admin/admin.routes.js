const express = require('express');
const service = require('./admin.service');

const router = express.Router();
router.get('/overview', service.getOverview);

module.exports = router;
