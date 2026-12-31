import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from '../shared/Layout';
import AuthPage from '../features/auth/AuthPage';
import ListingsPage from '../features/listings/ListingsPage';
import SearchPage from '../features/search/SearchPage';
import DeliveryPage from '../features/delivery/DeliveryPage';
import PricesPage from '../features/prices/PricesPage';
import NotificationsPage from '../features/notifications/NotificationsPage';
import OffersPage from '../features/offers/OffersPage';
import UssdDemoPage from '../features/ussd-demo/UssdDemoPage';
import AdminPage from '../features/admin/AdminPage';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<ListingsPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/delivery" element={<DeliveryPage />} />
        <Route path="/prices" element={<PricesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/ussd-demo" element={<UssdDemoPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </Layout>
  );
}

