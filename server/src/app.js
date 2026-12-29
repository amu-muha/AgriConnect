const express = require('express');
const cors = require('cors');

const { errorHandler } = require('./middleware/error.middleware');

const authRoutes = require('./modules/auth/auth.routes');
const listingsRoutes = require('./modules/listings/listings.routes');
const searchRoutes = require('./modules/search/search.routes');
const pricesRoutes = require('./modules/prices/prices.routes');
const offersRoutes = require('./modules/offers/offers.routes');
const deliveryRoutes = require('./modules/delivery/delivery.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');
const adminRoutes = require('./modules/admin/admin.routes');
const ussdRoutes = require('./modules/ussd/ussd.routes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'agriconnect-server' });
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/prices', pricesRoutes);
app.use('/api/offers', offersRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ussd', ussdRoutes);

app.use(errorHandler);

module.exports = app;
