const express = require('express');
const controller = require('./admin.controller');

const router = express.Router();

router.get('/overview', controller.getOverview);

module.exports = router;
