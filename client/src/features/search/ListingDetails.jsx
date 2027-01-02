import React, { useEffect, useState } from 'react';
import { member4Request } from './member4Api';

export default function ListingDetails({ id, onClose, onFavorite, busy }) {
  const [listing, setListing] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setListing(null);
    setError('');
    member4Request(`/search/listings/${id}`, { signal: controller.signal })
      .then(({ data }) => setListing(data))
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => controller.abort();
  }, [id]);
  return (
    <section className="m4-panel" aria-label="Listing details">
      <button type="button" onClick={onClose}>Close details</button>
      {error && <p role="alert">{error}</p>}
      {!listing && !error && <p>Loading details…</p>}
      {listing && <>
        <h3>{listing.category_name_en}</h3>
        <p>Producer: {listing.producer_name}</p>
        <p>{listing.quantity} {listing.unit_code} · {listing.expected_price} per {listing.unit_code}</p>
        <p>Grade: {listing.grade || 'Not specified'}</p>
        <p>Location: {[listing.location_text, listing.woreda_name_en, listing.region_name_en].filter(Boolean).join(', ')}</p>
        <p>Available {listing.available_from} to {listing.available_until}</p>
        {listing.photos?.length > 0 && <ul>{listing.photos.map((photo) =>
          <li key={photo.photo_id}>{photo.file_path}</li>)}</ul>}
        <button type="button" disabled={busy} onClick={async () => {
          const ok = await onFavorite(listing);
          if (ok) setListing((old) => old && ({ ...old, is_favorite: !old.is_favorite }));
        }}>{listing.is_favorite ? 'Remove favorite' : 'Save favorite'}</button>
      </>}
    </section>
  );
}
