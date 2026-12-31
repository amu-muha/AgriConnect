import React from 'react';

export default function Layout({ children }) {
  return (
    <div className="app-layout">
      <header className="app-header">
        <h1>AgriConnect</h1>
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}

