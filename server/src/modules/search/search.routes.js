import express from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import * as service from './search.service.js';

const router = express.Router();

router.get('/search/listings', requireAuth, requireRole('buyer'), service.searchListings);
router.get('/search/listings/:id', requireAuth, requireRole('buyer'), service.getListingDetails);
router.get('/favorites', requireAuth, requireRole('buyer'), service.getFavorites);
router.post('/favorites', requireAuth, requireRole('buyer'), service.addFavorite);
router.delete('/favorites/:id', requireAuth, requireRole('buyer'), service.removeFavorite);
router.get('/alerts', requireAuth, requireRole('buyer'), service.getAlerts);
router.post('/alerts', requireAuth, requireRole('buyer'), service.createAlert);
router.delete('/alerts/:id', requireAuth, requireRole('buyer'), service.cancelAlert);

export default router;
