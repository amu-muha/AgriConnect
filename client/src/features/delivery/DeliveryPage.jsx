import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import DeliveryForm from './DeliveryForm';
import { member4Request } from '../search/member4Api';
import '../search/search.css';

const transitions = {
  planned: ['ready', 'issue_reported'],
  ready: ['in_transit', 'issue_reported'],
  in_transit: ['delivered', 'issue_reported'],
  delivered: ['issue_reported'],
  issue_reported: ['planned', 'ready', 'in_transit', 'delivered'],
};
const label = (value) => value.replaceAll('_', ' ');

export default function DeliveryPage() {
  const [input, setInput] = useState('');
  const [id, setId] = useState(null);
  const [delivery, setDelivery] = useState(null);
  const [canCreate, setCanCreate] = useState(false);
  const [status, setStatus] = useState('');
  const [issue, setIssue] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function lookup(e) {
    e.preventDefault();
    const nextId = input.trim();
    setBusy(true); setError(''); setMessage(''); setDelivery(null); setCanCreate(false); setId(null);
    try {
      const { data } = await member4Request('/transactions/' + nextId + '/delivery');
      setId(nextId); setDelivery(data);
    } catch (err) {
      // A missing delivery and a missing transaction both return 404. Creation
      // checks that the transaction exists and belongs to the current user.
      if (err.status === 404) { setId(nextId); setCanCreate(true); setMessage('No delivery found. If this is your active transaction, you can arrange it below.'); }
      else setError(err.message);
    } finally { setBusy(false); }
  }
  async function mutate(path, method, body) {
    setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await member4Request('/transactions/' + id + '/delivery' + path, { method, body });
      setDelivery(data); setCanCreate(false); setStatus(''); setIssue(''); setMessage('Delivery updated.');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return (
    <section className="member4">
      <h2>Delivery</h2>
      <nav><Link to="/search">Search produce</Link></nav>
      <form className="m4-panel" onSubmit={lookup}>
        <label>Transaction ID
          <input type="number" min="1" step="1" required value={input} onChange={(e) => setInput(e.target.value)} />
        </label>
        <button disabled={busy}>Find delivery</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {canCreate && <DeliveryForm key={id} busy={busy} onCreate={(body) => mutate('', 'POST', body)} />}
      {delivery && <section className="m4-panel">
        <h3>Transaction {id}</h3>
        <p>Status: <strong>{label(delivery.status)}</strong></p>
        <p>Method: {delivery.method}</p>
        <p>Location: {delivery.delivery_location}</p>
        <p>Planned date: {delivery.planned_date}</p>
        {delivery.note && <p>Note: {delivery.note}</p>}
        {delivery.issue_note && <p>Issue: {delivery.issue_note}</p>}
        {delivery.viewer_role === 'producer' && transitions[delivery.status] &&
          <form onSubmit={(e) => {
            e.preventDefault(); mutate('/status', 'PATCH', { status, ...(status === 'issue_reported' && { issue_note: issue }) });
          }}>
            <label>Update status
              <select required value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">Choose status</option>
                {transitions[delivery.status].map((value) => <option key={value} value={value}>{label(value)}</option>)}
              </select>
            </label>
            {status === 'issue_reported' && <label>Describe the issue
              <textarea required maxLength={500} value={issue} onChange={(e) => setIssue(e.target.value)} />
            </label>}
            <button disabled={busy || !status}>Update delivery</button>
          </form>}
        {delivery.viewer_role === 'buyer' && delivery.status === 'delivered' &&
          <button disabled={busy} onClick={() => mutate('/confirm', 'POST')}>Confirm receipt</button>}
      </section>}
    </section>
  );
}
