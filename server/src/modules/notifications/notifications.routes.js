import express from 'express';
import { requireAuth } from '../../middleware/auth.js';
import * as service from './notifications.service.js';

const router = express.Router();

router.get('/notifications', requireAuth, service.getNotifications);
router.patch('/notifications/:id/read', requireAuth, service.markRead);

export default router;
