import express from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import * as service from './listings.service.js';

const router = express.Router();

router.post('/listings', requireAuth, requireRole('producer'), service.createListing);
router.get('/listings/mine', requireAuth, requireRole('producer'), service.getMyListings);
router.patch('/listings/:id', requireAuth, requireRole('producer'), service.updateListing);
router.delete('/listings/:id', requireAuth, requireRole('producer'), service.deleteListing);
router.patch('/listings/:id/status', requireAuth, requireRole('producer'), service.setListingStatus);
router.post('/listings/:id/photos', requireAuth, requireRole('producer'), service.addPhoto);
router.patch('/admin/listings/:id/moderate', requireAuth, requireRole('admin'), service.moderateListing);

export default router;
