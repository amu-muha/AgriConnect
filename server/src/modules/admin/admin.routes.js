const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./admin.service');

const router = express.Router();
router.use(requireAuth, requireRole('admin'));
router.get('/overview', service.getOverview);

module.exports = router;
