import React from 'react';
import UserVerification from './UserVerification';
import Reports from './Reports';

export default function AdminPage() {
  return (
    <section>
      <h2>Admin Dashboard</h2>
      <UserVerification />
      <Reports />
    </section>
  );
}

