const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./listings.service');

const router = express.Router();
router.get('/', service.getAll);
router.post('/', requireAuth, requireRole('producer'), service.create);

module.exports = router;
