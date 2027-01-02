import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ListingDetails from './ListingDetails';
import { member4Request } from './member4Api';
import './search.css';

const empty = { q: '', category_id: '', region_id: '', min_price: '', max_price: '', sort: 'newest' };

export default function SearchPage() {
  const [draft, setDraft] = useState(empty);
  const [filters, setFilters] = useState(empty);
  const [page, setPage] = useState(1);
  const [revision, refresh] = useState(0);
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [selected, select] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('search');
  const [saved, setSaved] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [alertForm, setAlertForm] = useState({ category_id: '', region_id: '' });

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    async function load() {
      try {
        if (tab === 'search') {
          const query = new URLSearchParams({ page: String(page), limit: '20' });
          Object.entries(filters).forEach(([key, value]) => { if (value !== '') query.set(key, value); });
          const response = await member4Request('/search/listings?' + query, { signal: controller.signal });
          setResults(response.data);
          setTotal(response.meta.total);
        } else {
          const response = await member4Request(tab === 'favorites' ? '/favorites' : '/alerts', { signal: controller.signal });
          (tab === 'favorites' ? setSaved : setAlerts)(response.data);
        }
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [filters, page, revision, tab]);

  async function changeFavorite(listing) {
    if (busy) return false;
    setBusy(true); setError(''); setMessage('');
    try {
      await member4Request(listing.is_favorite ? '/favorites/' + listing.listing_id : '/favorites', {
        method: listing.is_favorite ? 'DELETE' : 'POST',
        ...(listing.is_favorite ? {} : { body: { listing_id: listing.listing_id } }),
      });
      setMessage(listing.is_favorite ? 'Favorite removed.' : 'Favorite saved.');
      refresh((n) => n + 1);
      return true;
    } catch (err) { setError(err.message); return false; }
    finally { setBusy(false); }
  }
  async function changeAlert(id) {
    setBusy(true); setError(''); setMessage('');
    try {
      await member4Request(id ? '/alerts/' + id : '/alerts', {
        method: id ? 'DELETE' : 'POST',
        ...(!id && { body: alertForm }),
      });
      setMessage(id ? 'Alert cancelled.' : 'Alert saved.');
      refresh((n) => n + 1);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  function switchTab(next) {
    setTab(next); select(null); setMessage(''); setError('');
  }
  return (
    <section className="member4">
      <h2>Search produce</h2>
      <nav aria-label="Buyer tools">
        {['search', 'favorites', 'alerts'].map((name) =>
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => switchTab(name)}>{name}</button>)}
        <Link to="/delivery">Delivery</Link>
      </nav>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {tab === 'search' && <form className="m4-panel" onSubmit={(e) => {
        e.preventDefault(); setPage(1); setFilters({ ...draft }); select(null);
      }}>
        <div className="m4-grid">
          {[
            ['q', 'Crop or location'], ['category_id', 'Category ID'], ['region_id', 'Region ID'],
            ['min_price', 'Minimum price'], ['max_price', 'Maximum price'],
          ].map(([key, label]) => <label key={key}>{label}
            <input value={draft[key]} type={key === 'q' ? 'text' : 'number'}
              min={key.endsWith('_id') ? '1' : '0'} step={key.endsWith('_id') ? '1' : '0.01'}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
          </label>)}
          <label>Sort
            <select value={draft.sort} onChange={(e) => setDraft({ ...draft, sort: e.target.value })}>
              <option value="newest">Newest</option><option value="price_asc">Price low to high</option>
              <option value="price_desc">Price high to low</option><option value="quantity_desc">Quantity high to low</option>
            </select>
          </label>
        </div>
        <button type="submit">Search</button>
        <button type="button" onClick={() => { setDraft(empty); setFilters({ ...empty }); setPage(1); select(null); }}>Reset</button>
      </form>}
      {tab === 'alerts' && <form className="m4-panel" onSubmit={(e) => { e.preventDefault(); changeAlert(); }}>
        <h3>Create a price-independent listing alert</h3>
        {['category_id', 'region_id'].map((key) => <label key={key}>{key === 'category_id' ? 'Category ID' : 'Region ID'}
          <input required type="number" min="1" step="1" value={alertForm[key]}
            onChange={(e) => setAlertForm({ ...alertForm, [key]: e.target.value })} />
        </label>)}
        <button disabled={busy}>Save alert</button>
      </form>}
      {loading && <p role="status">Loading…</p>}
      {!loading && tab === 'alerts' && <ul>{alerts.map((alert) =>
        <li key={alert.subscription_id}>{alert.category_name_en} · {alert.region_name_en}{' '}
          <button disabled={busy} onClick={() => changeAlert(alert.subscription_id)}>Cancel alert</button>
        </li>)}</ul>}
      {!loading && tab !== 'alerts' && <>
        {(tab === 'search' ? results : saved).length === 0 && !error && <p>No listings found.</p>}
        <div className="m4-grid">{(tab === 'search' ? results : saved).map((listing) =>
          <article key={listing.listing_id} className="m4-panel">
            <h3>{listing.category_name_en}</h3>
            <p>{listing.region_name_en} · {listing.quantity} {listing.unit_code}</p>
            <p>Price: {listing.expected_price} / {listing.unit_code}</p>
            <button onClick={() => select(listing.listing_id)}>Details</button>{' '}
            <button disabled={busy} onClick={() => changeFavorite(listing)}>{listing.is_favorite ? 'Remove favorite' : 'Save favorite'}</button>
          </article>)}</div>
        {tab === 'search' && <div className="m4-pages">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} · {total} results</span>
          <button disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Next</button>
        </div>}
      </>}
      {selected && <ListingDetails key={selected + ':' + revision} id={selected} busy={busy}
        onClose={() => select(null)} onFavorite={changeFavorite} />}
    </section>
  );
}
