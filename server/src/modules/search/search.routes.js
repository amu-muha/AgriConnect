const express = require('express');
const service = require('./search.service');

const router = express.Router();
router.get('/', service.searchListings);

module.exports = router;
