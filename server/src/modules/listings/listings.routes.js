const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./listings.service');

const router = express.Router();

router.post('/listings', requireAuth, requireRole('producer'), service.createListing);
router.get('/listings/mine', requireAuth, requireRole('producer'), service.getMyListings);
router.patch('/listings/:id', requireAuth, requireRole('producer'), service.updateListing);
router.delete('/listings/:id', requireAuth, requireRole('producer'), service.deleteListing);
router.patch('/listings/:id/status', requireAuth, requireRole('producer'), service.setListingStatus);
router.post('/listings/:id/photos', requireAuth, requireRole('producer'), service.addPhoto);
router.patch('/admin/listings/:id/moderate', requireAuth, requireRole('admin'), service.moderateListing);

module.exports = router;
