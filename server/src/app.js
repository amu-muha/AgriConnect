import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import pool from './config/db.js';
import AppError from './utils/AppError.js';
import { errorHandler } from './middleware/error.js';

import authRoutes from './modules/auth/auth.routes.js';
import listingsRoutes from './modules/listings/listings.routes.js';
import searchRoutes from './modules/search/search.routes.js';
import deliveryRoutes from './modules/delivery/delivery.routes.js';
import pricesRoutes from './modules/prices/prices.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import offersRoutes from './modules/offers/offers.routes.js';
import ussdRoutes from './modules/ussd/ussd.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';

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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`AgriConnect server listening on port ${port}`);
  });
}

export default app;
