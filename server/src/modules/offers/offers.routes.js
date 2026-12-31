const express = require('express');
const { requireAuth, requireRole } = require('../../middleware/auth');
const service = require('./offers.service');

const router = express.Router();

router.post('/inquiries', requireAuth, requireRole('buyer'), service.sendInquiry);
router.get('/inquiries', requireAuth, requireRole('producer', 'buyer'), service.getInquiries);
router.post('/offers', requireAuth, requireRole('buyer'), service.makeOffer);
router.get('/offers', requireAuth, requireRole('producer', 'buyer'), service.getOffers);
router.patch('/offers/:id/respond', requireAuth, requireRole('producer', 'buyer'), service.respondToOffer);
router.get('/transactions', requireAuth, requireRole('producer', 'buyer'), service.getTransactions);
router.get('/transactions/:id', requireAuth, requireRole('producer', 'buyer'), service.getTransaction);
router.patch('/transactions/:id/status', requireAuth, requireRole('producer', 'buyer'), service.setTransactionStatus);
router.post('/transactions/:id/ratings', requireAuth, requireRole('producer', 'buyer'), service.rateParty);

module.exports = router;
