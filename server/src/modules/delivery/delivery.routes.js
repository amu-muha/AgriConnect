import express from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import * as service from './delivery.service.js';

const router = express.Router();

router.post('/transactions/:id/delivery', requireAuth, requireRole('buyer', 'producer'), service.createDelivery);
router.get('/transactions/:id/delivery', requireAuth, requireRole('buyer', 'producer'), service.getDelivery);
router.patch('/transactions/:id/delivery/status', requireAuth, requireRole('producer'), service.updateDeliveryStatus);
router.post('/transactions/:id/delivery/confirm', requireAuth, requireRole('buyer'), service.confirmDelivery);

export default router;
