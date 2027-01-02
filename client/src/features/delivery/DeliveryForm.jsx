import React, { useState } from 'react';

export default function DeliveryForm({ onCreate, busy }) {
  const [form, setForm] = useState({ method: 'pickup', delivery_location: '', planned_date: '', note: '' });
  return (
    <form className="m4-panel" aria-label="Delivery arrangement" onSubmit={(e) => {
      e.preventDefault(); onCreate({ ...form, note: form.note.trim() || null });
    }}>
      <h3>Arrange delivery</h3>
      <label>Method
        <input required maxLength={30} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} />
      </label>
      <label>Delivery location
        <input required maxLength={200} value={form.delivery_location} onChange={(e) => setForm({ ...form, delivery_location: e.target.value })} />
      </label>
      <label>Planned date
        <input required type="date" value={form.planned_date} onChange={(e) => setForm({ ...form, planned_date: e.target.value })} />
      </label>
      <label>Note (optional)
        <textarea maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
      </label>
      <button disabled={busy}>Create arrangement</button>
    </form>
  );
}
