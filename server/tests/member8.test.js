import test from 'node:test';
import assert from 'node:assert/strict';
import { call, token } from './helpers.js';

const BASE = 'http://localhost:3000/api';

test('GET /categories without token returns 200 with Teff and Maize', async () => {
  const r = await call('GET', '/categories');
  assert.strictEqual(r.status, 200);
  const names = r.json.data.map((c) => c.name_en);
  assert.ok(names.includes('Teff'));
  assert.ok(names.includes('Maize'));
});

test('GET /admin/dashboard on fresh data returns expected counts', async () => {
  const r = await call('GET', '/admin/dashboard', 1);
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(r.json.data, {
    users: 4,
    active_listings: 2,
    offers: { offered: 1, countered: 0, accepted: 1, rejected: 0, cancelled: 0 },
    transactions: { accepted: 1, completed: 0, cancelled: 0 },
    ussd_sessions: 0,
    failed_sessions: 0,
  });
});

test('Buyer creates a category -> 403', async () => {
  const r = await call('POST', '/categories', 3, {
    name_en: 'Wheat',
    name_am: 'ስንዴ',
  });
  assert.strictEqual(r.status, 403);
  assert.strictEqual(r.json.error.code, 'FORBIDDEN');
});

test('Admin creates category without name_am -> 400', async () => {
  const r = await call('POST', '/categories', 1, { name_en: 'Wheat' });
  assert.strictEqual(r.status, 400);
  assert.strictEqual(r.json.error.code, 'VALIDATION_ERROR');
});

test('Create unit "kg" again -> 409', async () => {
  const r = await call('POST', '/units', 1, {
    unit_code: 'kg',
    name_en: 'Kilogram',
    name_am: 'ኪሎግራም',
  });
  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.json.error.code, 'CONFLICT');
});

test('Woreda with a missing zone -> 404', async () => {
  const r = await call('POST', '/locations', 1, {
    type: 'woreda',
    parent_id: 9999,
    name_en: 'Unknown Woreda',
    name_am: 'ያልታወቀ',
  });
  assert.strictEqual(r.status, 404);
  assert.strictEqual(r.json.error.code, 'NOT_FOUND');
});

test('Create a category, read audit log, then deactivate it', async () => {
  const created = await call('POST', '/categories', 1, {
    name_en: 'Barley',
    name_am: 'ገብስ',
  });
  assert.strictEqual(created.status, 201);
  const catId = created.json.data.category_id;

  const auditRes = await call('GET', '/admin/audit-log', 1);
  assert.strictEqual(auditRes.status, 200);
  assert.ok(Array.isArray(auditRes.json.data));
  assert.ok(
    auditRes.json.data.some(
      (row) => row.action === 'category_created' && row.target === `category:${catId}`
    )
  );

  const deactivated = await call('PATCH', `/categories/${catId}`, 1, { active: false });
  assert.strictEqual(deactivated.status, 200);
  assert.strictEqual(deactivated.json.data.active, false);

  const list = await call('GET', '/categories');
  assert.strictEqual(list.status, 200);
  assert.ok(!list.json.data.some((c) => c.category_id === catId));
});

test('Report users, format csv -> 200 text/csv with BOM', async () => {
  const res = await fetch(`${BASE}/admin/reports/users?format=csv`, {
    headers: { Authorization: `Bearer ${token(1)}` },
  });
  assert.strictEqual(res.status, 200);
  assert.ok(res.headers.get('content-type').includes('text/csv'));
  const raw = Buffer.from(await res.arrayBuffer());
  assert.deepStrictEqual(raw.subarray(0, 3), Buffer.from([0xef, 0xbb, 0xbf]));
  const text = raw.subarray(3).toString('utf8');
  assert.ok(text.includes('"role","region","registered","verified","pending"'));
});

test('Report audit, format pdf -> 200 application/pdf', async () => {
  const res = await fetch(`${BASE}/admin/reports/audit?format=pdf`, {
    headers: { Authorization: `Bearer ${token(1)}` },
  });
  assert.strictEqual(res.status, 200);
  assert.ok(res.headers.get('content-type').includes('application/pdf'));
  const buf = Buffer.from(await res.arrayBuffer());
  assert.ok(buf.subarray(0, 5).toString('ascii').startsWith('%PDF-'));
});

test('Report prices, format csv -> 400', async () => {
  const r = await call('GET', '/admin/reports/prices?format=csv', 1);
  assert.strictEqual(r.status, 400);
  assert.strictEqual(r.json.error.code, 'VALIDATION_ERROR');
});

test('Report type "abc" -> 404', async () => {
  const r = await call('GET', '/admin/reports/abc', 1);
  assert.strictEqual(r.status, 404);
  assert.strictEqual(r.json.error.code, 'NOT_FOUND');
});

