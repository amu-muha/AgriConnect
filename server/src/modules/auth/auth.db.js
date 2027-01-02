import pool from '../../config/db.js';

export const SAFE_USER_COLUMNS = `
  user_id, full_name, phone, email, role, status,
  region_id, zone_id, woreda_id, kebele,
  language, email_notifications, ussd_enabled
`;

export async function createUser(data, conn = pool) {
  const [result] = await conn.query(
    `INSERT INTO users (
      full_name, phone, email, password_hash, ussd_pin_hash,
      role, status, region_id, zone_id, woreda_id,
      kebele, language, email_notifications, ussd_enabled
    ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.full_name,
      data.phone,
      data.email ?? null,
      data.password_hash ?? null,
      data.ussd_pin_hash ?? null,
      data.role,
      data.region_id,
      data.zone_id,
      data.woreda_id,
      data.kebele ?? null,
      data.language ?? 'am',
      data.email_notifications ? 1 : 0,
      data.ussd_enabled === undefined ? 1 : (data.ussd_enabled ? 1 : 0),
    ]
  );
  return result.insertId;
}

export async function createProducerProfile(userId, profile = {}, conn = pool) {
  await conn.query(
    `INSERT INTO producer_profiles (user_id, organization_name, license_no, farm_type)
     VALUES (?, ?, ?, ?)`,
    [
      userId,
      profile.organization_name ?? null,
      profile.license_no ?? null,
      profile.farm_type ?? null,
    ]
  );
}

export async function findById(userId, conn = pool) {
  const [rows] = await conn.query(
    `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE user_id = ?`,
    [userId]
  );
  return rows[0] ?? null;
}

export async function findByPhone(phone) {
  const [rows] = await pool.query(
    `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE phone = ?`,
    [phone]
  );
  return rows[0] ?? null;
}

export async function findByLoginForAuth(login) {
  const [rows] = await pool.query(
    `SELECT ${SAFE_USER_COLUMNS}, password_hash FROM users WHERE email = ? OR phone = ? LIMIT 1`,
    [login, login]
  );
  return rows[0] ?? null;
}

export async function findByEmail(email) {
  const [rows] = await pool.query(
    `SELECT user_id, email FROM users WHERE email = ? LIMIT 1`,
    [email]
  );
  return rows[0] ?? null;
}

export async function findPinState(userId) {
  const [rows] = await pool.query(
    `SELECT user_id, ussd_pin_hash, pin_attempts,
            (pin_locked_until IS NOT NULL AND pin_locked_until > NOW()) AS is_locked
     FROM users WHERE user_id = ?`,
    [userId]
  );
  return rows[0] ?? null;
}

export async function resetPinAttempts(userId) {
  await pool.query(
    'UPDATE users SET pin_attempts = 0, pin_locked_until = NULL WHERE user_id = ?',
    [userId]
  );
}

export async function updatePinAttempts(userId, attempts) {
  await pool.query(
    'UPDATE users SET pin_attempts = ? WHERE user_id = ?',
    [attempts, userId]
  );
}

export async function lockPin(userId, minutes = 15) {
  await pool.query(
    'UPDATE users SET pin_attempts = 0, pin_locked_until = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE user_id = ?',
    [minutes, userId]
  );
}

export async function setPinHash(userId, pinHash) {
  await pool.query(
    'UPDATE users SET ussd_pin_hash = ?, pin_attempts = 0, pin_locked_until = NULL WHERE user_id = ?',
    [pinHash, userId]
  );
}

export async function setResetToken(userId, tokenHash, minutes = 30) {
  await pool.query(
    'UPDATE users SET reset_token_hash = ?, reset_expires_at = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE user_id = ?',
    [tokenHash, minutes, userId]
  );
}

export async function findByValidResetToken(tokenHash) {
  const [rows] = await pool.query(
    `SELECT user_id FROM users
     WHERE reset_token_hash = ? AND reset_expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );
  return rows[0] ?? null;
}

export async function updatePasswordAndClearReset(userId, passwordHash) {
  await pool.query(
    `UPDATE users
     SET password_hash = ?, reset_token_hash = NULL, reset_expires_at = NULL
     WHERE user_id = ?`,
    [passwordHash, userId]
  );
}

export async function updateUserFields(userId, fields) {
  const entries = Object.entries(fields);
  if (!entries.length) return;
  const setClause = entries.map(([key]) => `${key} = ?`).join(', ');
  const values = entries.map(([, value]) => value);
  await pool.query(
    `UPDATE users SET ${setClause} WHERE user_id = ?`,
    [...values, userId]
  );
}

export async function listUsers({ status, role } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (role) {
    conditions.push('role = ?');
    params.push(role);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT ${SAFE_USER_COLUMNS} FROM users ${where} ORDER BY user_id ASC`,
    params
  );
  return rows;
}

export async function updateUserStatus(userId, status, rejectReason) {
  await pool.query(
    'UPDATE users SET status = ?, reject_reason = ? WHERE user_id = ?',
    [status, rejectReason ?? null, userId]
  );
}

export default {
  SAFE_USER_COLUMNS,
  createUser,
  createProducerProfile,
  findById,
  findByPhone,
  findByLoginForAuth,
  findByEmail,
  findPinState,
  resetPinAttempts,
  updatePinAttempts,
  lockPin,
  setPinHash,
  setResetToken,
  findByValidResetToken,
  updatePasswordAndClearReset,
  updateUserFields,
  listUsers,
  updateUserStatus,
};
