const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./config/db');
const AppError = require('./utils/AppError');
const { errorHandler } = require('./middleware/error');

const authRoutes = require('./modules/auth/auth.routes');
const listingsRoutes = require('./modules/listings/listings.routes');
const searchRoutes = require('./modules/search/search.routes');
const deliveryRoutes = require('./modules/delivery/delivery.routes');
const pricesRoutes = require('./modules/prices/prices.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');
const offersRoutes = require('./modules/offers/offers.routes');
const ussdRoutes = require('./modules/ussd/ussd.routes');
const adminRoutes = require('./modules/admin/admin.routes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const healthHandler = async (req, res) => {
  const [rows] = await pool.query('SELECT 1 AS ok');
  res.json({ data: { status: 'ok', db: rows.length ? 'ok' : 'error' } });
};

app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

app.use('/api', authRoutes);
app.use('/api', listingsRoutes);
app.use('/api', searchRoutes);
app.use('/api', deliveryRoutes);
app.use('/api', pricesRoutes);
app.use('/api', notificationsRoutes);
app.use('/api', offersRoutes);
app.use('/api', ussdRoutes);
app.use('/api', adminRoutes);

app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Route not found'));
});

app.use(errorHandler);

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`AgriConnect server listening on port ${port}`);
  });
}

module.exports = app;
