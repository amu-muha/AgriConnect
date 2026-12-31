const test = require('node:test');
const assert = require('node:assert/strict');
const { call } = require('./helpers');
const pool = require('../src/config/db');
const AppError = require('../src/utils/AppError');
const { required, positive } = require('../src/middleware/validate');
const { errorHandler } = require('../src/middleware/error');
const { notify } = require('../src/modules/notifications/notifications.service');
const { logAdminAction } = require('../src/modules/admin/admin.audit');

test('GET /api/health returns 200 with status ok and db ok', async () => {
  const r = await call('GET', '/health');
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(r.json, { data: { status: 'ok', db: 'ok' } });
});

test('Protected routes reject missing or invalid tokens with 401', async () => {
  const noToken = await call('GET', '/offers');
  assert.strictEqual(noToken.status, 401);
  assert.strictEqual(noToken.json.error.code, 'UNAUTHORIZED');

  const res = await fetch('http://localhost:3000/api/offers', {
    headers: { Authorization: 'Bearer bad.token.value' },
  });
  const body = await res.json();
  assert.strictEqual(res.status, 401);
  assert.strictEqual(body.error.code, 'UNAUTHORIZED');
});

test('Protected routes reject wrong role with 403', async () => {
  const producerOnAdmin = await call('GET', '/admin/dashboard', 2);
  assert.strictEqual(producerOnAdmin.status, 403);
  assert.strictEqual(producerOnAdmin.json.error.code, 'FORBIDDEN');

  const buyerOnListings = await call('POST', '/listings', 3, {});
  assert.strictEqual(buyerOnListings.status, 403);
  assert.strictEqual(buyerOnListings.json.error.code, 'FORBIDDEN');
});

test('Correct role on unbuilt endpoint returns 501 NOT_IMPLEMENTED', async () => {
  const adminRes = await call('GET', '/admin/dashboard', 1);
  assert.strictEqual(adminRes.status, 501);
  assert.strictEqual(adminRes.json.error.code, 'NOT_IMPLEMENTED');

  const buyerOfferRes = await call('POST', '/offers', 3, {});
  assert.strictEqual(buyerOfferRes.status, 501);
  assert.strictEqual(buyerOfferRes.json.error.code, 'NOT_IMPLEMENTED');
});

test('Unknown URL returns 404 NOT_FOUND in standard JSON format', async () => {
  const res = await call('GET', '/does-not-exist');
  assert.strictEqual(res.status, 404);
  assert.deepStrictEqual(res.json, {
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  });
});

test('Bad JSON body returns 400 VALIDATION_ERROR', async () => {
  const res = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  const body = await res.json();
  assert.strictEqual(res.status, 400);
  assert.strictEqual(body.error.code, 'VALIDATION_ERROR');
});

test('AppError, required, and positive helpers behave as specified', () => {
  const err = new AppError(404, 'NOT_FOUND', 'Listing not found');
  assert.strictEqual(err.statusCode, 404);
  assert.strictEqual(err.code, 'NOT_FOUND');
  assert.strictEqual(err.message, 'Listing not found');

  assert.doesNotThrow(() => required({ name: 'Teff' }, ['name']));
  assert.throws(() => required({}, ['name', 'price']), (e) => {
    assert.strictEqual(e.statusCode, 400);
    assert.strictEqual(e.code, 'VALIDATION_ERROR');
    return true;
  });

  assert.doesNotThrow(() => positive(5, 'quantity'));
  assert.throws(() => positive(0, 'quantity'), (e) => {
    assert.strictEqual(e.statusCode, 400);
    assert.strictEqual(e.code, 'VALIDATION_ERROR');
    return true;
  });
});

test('errorHandler maps ER_DUP_ENTRY to 409 and unknown errors to 500 without details', () => {
  const makeRes = () => {
    const out = { status: null, body: null };
    return {
      out,
      status(code) { out.status = code; return this; },
      json(payload) { out.body = payload; return this; },
    };
  };

  const dupRes = makeRes();
  errorHandler({ code: 'ER_DUP_ENTRY' }, {}, dupRes, () => {});
  assert.strictEqual(dupRes.out.status, 409);
  assert.deepStrictEqual(dupRes.out.body, {
    error: { code: 'CONFLICT', message: 'Duplicate entry' },
  });

  const unknownRes = makeRes();
  errorHandler(new Error('sensitive internal detail'), {}, unknownRes, () => {});
  assert.strictEqual(unknownRes.out.status, 500);
  assert.deepStrictEqual(unknownRes.out.body, {
    error: { code: 'SERVER_ERROR', message: 'Internal server error' },
  });
});

test('pool.withTransaction rolls back on error', async () => {
  await assert.rejects(
    pool.withTransaction(async (conn) => {
      await conn.query(
        'INSERT INTO regions (name_en, name_am) VALUES (?, ?)',
        ['__RollbackTestRegion__', 'ሙከራ']
      );
      throw new Error('force rollback');
    }),
    /force rollback/
  );

  const [rows] = await pool.query(
    'SELECT * FROM regions WHERE name_en = ?',
    ['__RollbackTestRegion__']
  );
  assert.strictEqual(rows.length, 0);
});

test('notify and logAdminAction stubs can be imported and called', async () => {
  assert.strictEqual(typeof notify, 'function');
  assert.strictEqual(typeof logAdminAction, 'function');
  await notify(2, 'test', 'hello', null);
  await logAdminAction(1, 'test_action', 'listing:1');
});

test.after(async () => {
  await pool.end();
});

