import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './Layout';
import AuthPage from '../features/auth';
import ListingsPage from '../features/listings';
import SearchPage from '../features/search';
import PricesPage from '../features/prices';
import OffersPage from '../features/offers';
import DeliveryPage from '../features/delivery';
import NotificationsPage from '../features/notifications';
import AdminPage from '../features/admin';

export default function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<ListingsPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/prices" element={<PricesPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/delivery" element={<DeliveryPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </Layout>
  );
}
