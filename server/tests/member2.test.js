import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import pool from '../src/config/db.js';
import { call } from './helpers.js';
import { register, findByPhone, verifyPin } from '../src/modules/auth/auth.service.js';

const testPhone = '+251911000010';
let registeredUserId = null;

test('POST /auth/register creates pending producer without hashes', async () => {
  await pool.query('DELETE FROM producer_profiles WHERE user_id IN (SELECT user_id FROM users WHERE phone = ?)', [testPhone]);
  await pool.query('DELETE FROM users WHERE phone = ?', [testPhone]);

  const r = await call('POST', '/auth/register', null, {
    full_name: 'Abebe Kebede',
    phone: testPhone,
    role: 'producer',
    region_id: 1,
    zone_id: 1,
    woreda_id: 1,
    password: 'Test1234!',
  });

  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.json.data.status, 'pending');
  assert.strictEqual(r.json.data.phone, testPhone);
  assert.strictEqual(r.json.data.role, 'producer');
  assert.strictEqual(r.json.data.language, 'am');
  assert.strictEqual(r.json.data.email_notifications, false);
  assert.strictEqual(r.json.data.ussd_enabled, true);
  assert.strictEqual('password_hash' in r.json.data, false);
  assert.strictEqual('ussd_pin_hash' in r.json.data, false);
  registeredUserId = r.json.data.user_id;
});

test('POST /auth/register rejects duplicate phone with 409', async () => {
  const r = await call('POST', '/auth/register', null, {
    full_name: 'Abebe Kebede',
    phone: testPhone,
    role: 'producer',
    region_id: 1,
    zone_id: 1,
    woreda_id: 1,
    password: 'Test1234!',
  });
  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.json.error.code, 'CONFLICT');
});

test('POST /auth/register rejects role = admin with 400', async () => {
  const r = await call('POST', '/auth/register', null, {
    full_name: 'Fake Admin',
    phone: '+251911000099',
    role: 'admin',
    region_id: 1,
    zone_id: 1,
    woreda_id: 1,
    password: 'Test1234!',
  });
  assert.strictEqual(r.status, 400);
  assert.strictEqual(r.json.error.code, 'VALIDATION_ERROR');
});

test('POST /auth/login rejects buyer with wrong password (401)', async () => {
  const r = await call('POST', '/auth/login', null, {
    login: 'buyer@test.com',
    password: 'WrongPassword!',
  });
  assert.strictEqual(r.status, 401);
  assert.strictEqual(r.json.error.code, 'UNAUTHORIZED');
});

test('GET /users/me as user 3 returns 200 with no hashes', async () => {
  const r = await call('GET', '/users/me', 3);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.data.user_id, 3);
  assert.strictEqual('password_hash' in r.json.data, false);
  assert.strictEqual('ussd_pin_hash' in r.json.data, false);
});

test('Buyer calling GET /admin/users returns 403', async () => {
  const r = await call('GET', '/admin/users', 3);
  assert.strictEqual(r.status, 403);
  assert.strictEqual(r.json.error.code, 'FORBIDDEN');
});

test('Admin verifies user 4 returns 200 with status verified', async () => {
  const r = await call('PATCH', '/admin/users/4/status', 1, {
    status: 'verified',
  });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.data.status, 'verified');

  // Restore user 4 to pending so repeated test runs start clean
  await pool.query("UPDATE users SET status = 'pending', reject_reason = NULL WHERE user_id = 4");
});

test('verifyPin locks after 3 wrong attempts and throws 429 on 4th try', async () => {
  assert.ok(registeredUserId);
  await call('PUT', '/users/me/pin', registeredUserId, { pin: '1234' });

  assert.strictEqual(await verifyPin(registeredUserId, '0000'), false);
  assert.strictEqual(await verifyPin(registeredUserId, '0000'), false);
  assert.strictEqual(await verifyPin(registeredUserId, '0000'), false);

  await assert.rejects(
    verifyPin(registeredUserId, '1234'),
    (err) => err.statusCode === 429
  );
});

test('findByPhone returns safe user or null', async () => {
  const found = await findByPhone(testPhone);
  assert.ok(found);
  assert.strictEqual(found.user_id, registeredUserId);
  assert.strictEqual('password_hash' in found, false);
  assert.strictEqual('ussd_pin_hash' in found, false);

  const missing = await findByPhone('+251999999999');
  assert.strictEqual(missing, null);
});

test('register({ body }) works directly when called without res', async () => {
  const directPhone = '+251911000011';
  await pool.query('DELETE FROM producer_profiles WHERE user_id IN (SELECT user_id FROM users WHERE phone = ?)', [directPhone]);
  await pool.query('DELETE FROM users WHERE phone = ?', [directPhone]);

  const user = await register({
    body: {
      full_name: 'Direct Buyer',
      phone: directPhone,
      role: 'buyer',
      region_id: 1,
      zone_id: 1,
      woreda_id: 1,
      ussd_pin: '4321',
    },
  });

  assert.strictEqual(user.phone, directPhone);
  assert.strictEqual(user.status, 'pending');
  assert.strictEqual('ussd_pin_hash' in user, false);

  await pool.query('DELETE FROM users WHERE user_id = ?', [user.user_id]);
});

test.after(async () => {
  if (registeredUserId) {
    await pool.query('DELETE FROM producer_profiles WHERE user_id = ?', [registeredUserId]);
    await pool.query('DELETE FROM users WHERE user_id = ?', [registeredUserId]);
  }
  await pool.end();
});
