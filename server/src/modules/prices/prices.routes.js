import express from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import * as service from './prices.service.js';

const router = express.Router();

router.get('/prices', service.getCurrentPrices);
router.get('/prices/history', service.getPriceHistory);
router.post('/admin/prices', requireAuth, requireRole('admin'), service.createPrice);
router.patch('/admin/prices/:id', requireAuth, requireRole('admin'), service.updatePrice);

export default router;
