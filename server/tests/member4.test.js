import test from 'node:test';
import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';
import 'dotenv/config';
import pool from '../src/config/db.js';
import { call } from './helpers.js';
import * as search from '../src/modules/search/search.service.js';
import * as delivery from '../src/modules/delivery/delivery.service.js';

const isValidation = (error) => error.statusCode === 400 && error.code === 'VALIDATION_ERROR';

test('search parses filters and pagination', () => {
  assert.deepEqual(search.parseSearch({
    q: ' Teff ', category_id: '1', region_id: '2', min_price: '0',
    max_price: '9000.50', page: '2', limit: '10', sort: 'price_asc',
  }), {
    category_id: 1, region_id: 2, min_price: 0, max_price: 9000.5,
    q: 'Teff', sort: 'price_asc', page: 2, limit: 10, offset: 10,
  });
  assert.deepEqual(search.parseSearch(), { sort: 'newest', page: 1, limit: 20, offset: 0 });
});

test('search rejects invalid filters and pagination', () => {
  for (const query of [
    { category_id: '0' }, { region_id: '1.5' }, { q: ['Teff'] },
    { min_price: '-1' }, { max_price: 'NaN' }, { min_price: '10', max_price: '9' },
    { limit: '101' }, { page: '0' }, { sort: 'unknown' }, { q: 'x'.repeat(101) },
  ]) assert.throws(() => search.parseSearch(query), isValidation);
});

test('search returns pagination metadata and binds literal search terms', async (t) => {
  const calls = [];
  t.mock.method(pool, 'query', async (sql, values) => {
    calls.push({ sql, values });
    return sql.includes('COUNT(*)') ? [[{ total: 1 }]] : [[{ listing_id: 1, is_favorite: 1 }]];
  });
  const result = await search.searchListings({
    user: { id: 3 }, query: { q: 'Te_ff%', category_id: '1', limit: '5' },
  });
  assert.deepEqual(result, {
    data: [{ listing_id: 1, is_favorite: true }], meta: { page: 1, limit: 5, total: 1 },
  });
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0].values, [1, '%Te!_ff!%%', '%Te!_ff!%%', '%Te!_ff!%%']);
  assert.deepEqual(calls[1].values, [3, 1, '%Te!_ff!%%', '%Te!_ff!%%', '%Te!_ff!%%', 5, 0]);
});

test('missing listings and invalid identifiers return appropriate errors', async (t) => {
  t.mock.method(pool, 'query', async () => [[]]);
  await assert.rejects(search.getListingDetails({ user: { id: 3 }, params: { id: '99' } }),
    (error) => error.statusCode === 404);
  await assert.rejects(search.addFavorite({ user: { id: 3 }, body: { listing_id: 'bad' } }), isValidation);
  await assert.rejects(search.createAlert({ user: { id: 3 }, body: { category_id: 1 } }), isValidation);
});

// Integration checks use the running API and MySQL, as in the other member tests.
// Set SEARCH_UNIT_ONLY=1 to run just the isolated checks without Docker.
test('search API integration', { skip: process.env.SEARCH_UNIT_ONLY === '1' }, async (t) => {
  let buyerId;
  const listingIds = [];
  t.after(async () => {
    for (const id of listingIds) {
      await pool.query('DELETE FROM favorites WHERE listing_id = ?', [id]);
      await pool.query('DELETE FROM listings WHERE listing_id = ?', [id]);
    }
    if (buyerId) {
      await pool.query('DELETE FROM subscriptions WHERE user_id = ?', [buyerId]);
      await pool.query('DELETE FROM favorites WHERE user_id = ?', [buyerId]);
      await pool.query('DELETE FROM users WHERE user_id = ?', [buyerId]);
    }
  });
  const phone = '+2519' + String(randomInt(10000000, 100000000));
  const [buyer] = await pool.query(
    "INSERT INTO users (full_name, phone, role, status) VALUES (?, ?, 'buyer', 'verified')",
    ['Member 4 test buyer', phone]
  );
  buyerId = buyer.insertId;
  for (const [status, price] of [['active', 12345], ['active', 15000], ['hidden', 10000]]) {
    const [listing] = await pool.query(
      `INSERT INTO listings (producer_id, category_id, quantity, unit_code, grade, expected_price,
        available_from, available_until, region_id, location_text, status)
       VALUES (2, 1, 12, 'quintal', 'A', ?, '2000-01-01', '2099-12-31', 1, 'Member4 fixture', ?)`,
      [price, status]
    );
    listingIds.push(listing.insertId);
  }
  const [active, second, hidden] = listingIds;
  const request = (method, path, body) => call(method, path, buyerId, body);
  let r = await request('GET', '/search/listings?q=Member4%20fixture&category_id=1&limit=1&sort=price_asc');
  assert.equal(r.status, 200);
  assert.equal(r.json.meta.total, 2);
  assert.equal(r.json.data[0].listing_id, active);
  assert.equal(r.json.data[0].is_favorite, false);
  r = await request('GET', '/search/listings?q=Member4%20fixture&limit=1&page=2&sort=price_asc');
  assert.equal(r.json.data[0].listing_id, second);
  r = await request('GET', '/search/listings?q=Member4%20fixture&max_price=13000');
  assert.equal(r.json.meta.total, 1);
  assert.equal(r.json.data[0].listing_id, active);
  r = await request('GET', '/search/listings/' + active);
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.json.data.photos));
  assert.equal((await request('GET', '/search/listings/' + hidden)).status, 404);
  assert.equal((await request('GET', '/search/listings?min_price=20&max_price=10')).status, 400);
  assert.equal((await request('POST', '/favorites', { listing_id: hidden })).status, 404);
  assert.equal((await request('POST', '/favorites', { listing_id: active })).status, 201);
  assert.equal((await request('POST', '/favorites', { listing_id: active })).status, 409);
  r = await request('GET', '/favorites');
  assert.equal(r.json.data[0].listing_id, active);
  r = await request('GET', '/search/listings/' + active);
  assert.equal(r.json.data.is_favorite, true);
  assert.equal((await request('DELETE', '/favorites/' + active)).status, 200);
  assert.equal((await request('DELETE', '/favorites/' + active)).status, 404);
  r = await request('POST', '/alerts', { category_id: 1, region_id: 1 });
  assert.equal(r.status, 201);
  const id = r.json.data.subscription_id;
  assert.equal((await request('POST', '/alerts', { category_id: 1, region_id: 1 })).json.data.subscription_id, id);
  r = await request('GET', '/alerts');
  assert.equal(r.json.data[0].subscription_id, id);
  assert.equal((await request('DELETE', '/alerts/' + id)).status, 200);
  assert.deepEqual((await request('GET', '/alerts')).json.data, []);
});

test('delivery validates dates and status values', async () => {
  await assert.rejects(delivery.createDelivery({
    params: { id: '1' }, user: { id: 3 },
    body: { method: 'pickup', delivery_location: 'Market', planned_date: '2027-02-30' },
  }), isValidation);
  await assert.rejects(delivery.updateDeliveryStatus({
    params: { id: '1' }, user: { id: 2 }, body: { status: 'received' },
  }), isValidation);
});

test('delivery API lifecycle', { skip: process.env.SEARCH_UNIT_ONLY === '1' }, async (t) => {
  let offerId;
  let transactionId;
  t.after(async () => {
    if (transactionId) {
      await pool.query('DELETE FROM delivery_arrangements WHERE transaction_id = ?', [transactionId]);
      await pool.query('DELETE FROM transactions WHERE transaction_id = ?', [transactionId]);
    }
    if (offerId) await pool.query('DELETE FROM offers WHERE offer_id = ?', [offerId]);
  });
  const ref = (await import('node:crypto')).randomBytes(3).toString('hex').toUpperCase();
  const [offer] = await pool.query(
    `INSERT INTO offers (listing_id, buyer_id, created_by, quantity, price, proposed_date, status, ref_code)
     VALUES (1, 3, 3, 1, 100, '2027-01-15', 'accepted', ?)`, [ref]
  );
  offerId = offer.insertId;
  const [transaction] = await pool.query("INSERT INTO transactions (offer_id, status) VALUES (?, 'accepted')", [offerId]);
  transactionId = transaction.insertId;
  const path = '/transactions/' + transactionId + '/delivery';
  const body = { method: 'pickup', delivery_location: 'Bishoftu market', planned_date: '2027-01-15', note: 'Call on arrival' };
  assert.equal((await call('GET', path, 3)).status, 404);
  assert.equal((await call('POST', path, 3, body)).status, 201);
  assert.equal((await call('POST', path, 2, body)).status, 409);
  let r = await call('GET', path, 3);
  assert.equal(r.json.data.viewer_role, 'buyer');
  assert.equal(r.json.data.status, 'planned');
  assert.equal((await call('POST', path + '/confirm', 3)).status, 409);
  assert.equal((await call('PATCH', path + '/status', 2, { status: 'delivered' })).status, 409);
  assert.equal((await call('PATCH', path + '/status', 2, { status: 'issue_reported' })).status, 400);
  r = await call('PATCH', path + '/status', 2, { status: 'issue_reported', issue_note: 'Vehicle delayed' });
  assert.equal(r.status, 200);
  assert.equal(r.json.data.issue_note, 'Vehicle delayed');
  r = await call('PATCH', path + '/status', 2, { status: 'planned' });
  assert.equal(r.json.data.issue_note, null);
  for (const status of ['ready', 'in_transit', 'delivered']) {
    r = await call('PATCH', path + '/status', 2, { status });
    assert.equal(r.status, 200);
    assert.equal(r.json.data.status, status);
    assert.equal(r.json.data.viewer_role, 'producer');
  }
  r = await call('POST', path + '/confirm', 3);
  assert.equal(r.status, 200);
  assert.equal(r.json.data.status, 'received');
  assert.equal((await call('POST', path + '/confirm', 3)).status, 409);
});

test.after(async () => { await pool.end(); });
