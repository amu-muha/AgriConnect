import express from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import * as service from './admin.service.js';

const router = express.Router();

const handle = (fn, status = 200) => async (req, res) => {
  const data = await fn({
    user: req.user,
    params: req.params,
    query: req.query,
    body: req.body,
  });
  res.status(status).json({ data });
};

router.get('/categories', handle(service.getCategories));
router.get('/units', handle(service.getUnits));
router.get('/locations', handle(service.getLocations));
router.post('/categories', requireAuth, requireRole('admin'), handle(service.createCategory, 201));
router.post('/units', requireAuth, requireRole('admin'), handle(service.createUnit, 201));
router.post('/locations', requireAuth, requireRole('admin'), handle(service.createLocation, 201));
router.patch('/categories/:id', requireAuth, requireRole('admin'), handle(service.updateCategory));
router.patch('/units/:id', requireAuth, requireRole('admin'), handle(service.updateUnit));
router.patch('/locations/:id', requireAuth, requireRole('admin'), handle(service.updateLocation));
router.get('/admin/dashboard', requireAuth, requireRole('admin'), handle(service.getDashboard));
router.get('/admin/reports/:type', requireAuth, requireRole('admin'), async (req, res) => {
  const result = await service.getReport({
    user: req.user,
    params: req.params,
    query: req.query,
    body: req.body,
  });
  if (result.format === 'csv') {
    return res.type('text/csv').send(result.body);
  }
  if (result.format === 'pdf') {
    return res.type('application/pdf').send(result.body);
  }
  return res.json(result.body);
});

router.get('/admin/audit-log', requireAuth, requireRole('admin'), async (req, res) => {
  const result = await service.getAuditLog({
    user: req.user,
    params: req.params,
    query: req.query,
    body: req.body,
  });
  res.json(result);
});

export default router;
