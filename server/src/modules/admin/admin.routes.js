const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./admin.service');

const router = express.Router();

router.get('/categories', service.getCategories);
router.get('/units', service.getUnits);
router.get('/locations', service.getLocations);
router.post('/categories', requireAuth, requireRole('admin'), service.createCategory);
router.post('/units', requireAuth, requireRole('admin'), service.createUnit);
router.post('/locations', requireAuth, requireRole('admin'), service.createLocation);
router.patch('/categories/:id', requireAuth, requireRole('admin'), service.updateCategory);
router.patch('/units/:id', requireAuth, requireRole('admin'), service.updateUnit);
router.patch('/locations/:id', requireAuth, requireRole('admin'), service.updateLocation);
router.get('/admin/dashboard', requireAuth, requireRole('admin'), service.getDashboard);
router.get('/admin/reports/:type', requireAuth, requireRole('admin'), service.getReport);
router.get('/admin/audit-log', requireAuth, requireRole('admin'), service.getAuditLog);

module.exports = router;
