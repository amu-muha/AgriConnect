import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../../config/db.js';
import AppError from '../../utils/AppError.js';
import { required } from '../../middleware/validate.js';
import { notify } from '../notifications/notifications.service.js';
import { logAdminAction } from '../admin/admin.audit.js';
import * as listings from '../listings/listings.service.js';
import * as db from './auth.db.js';

const PHONE_REGEX = /^\+251[79]\d{8}$/;
const PIN_REGEX = /^\d{4}$/;
const ALLOWED_REGISTER_ROLES = new Set(['producer', 'buyer']);
const ALLOWED_ALL_ROLES = new Set(['producer', 'buyer', 'admin']);
const ALLOWED_STATUSES = new Set(['pending', 'verified', 'rejected', 'suspended']);
const ALLOWED_ADMIN_STATUS_UPDATES = new Set(['verified', 'rejected', 'suspended']);
const ALLOWED_LANGUAGES = new Set(['am', 'en']);
const SALT_ROUNDS = 10;
const PIN_MAX_ATTEMPTS = 3;
const PIN_LOCK_MINUTES = 15;
const RESET_TOKEN_MINUTES = 30;

function toSafeUser(row) {
  if (!row) return null;
  return {
    user_id: row.user_id,
    full_name: row.full_name,
    phone: row.phone,
    email: row.email ?? null,
    role: row.role,
    status: row.status,
    region_id: row.region_id ?? null,
    zone_id: row.zone_id ?? null,
    woreda_id: row.woreda_id ?? null,
    kebele: row.kebele ?? null,
    language: row.language,
    email_notifications: Boolean(row.email_notifications),
    ussd_enabled: Boolean(row.ussd_enabled),
  };
}

function trimOrNull(value) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed || null;
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function validatePhone(phone) {
  if (typeof phone !== 'string' || !PHONE_REGEX.test(phone)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Phone must match +251[79]XXXXXXXX');
  }
}

function validatePassword(password, fieldName = 'password') {
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} must be at least 8 characters`);
  }
}

function validatePin(pin) {
  if (pin === undefined || pin === null || !PIN_REGEX.test(String(pin))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'PIN must be exactly 4 digits');
  }
}

/**
 * Find a user by phone number. Returns safe User object or null.
 */
export async function findByPhone(phone) {
  const row = await db.findByPhone(phone);
  return toSafeUser(row);
}

/**
 * Verify a user's 4-digit USSD PIN.
 * Throws 429 if locked. Returns true on match, false on mismatch.
 * At 3 wrong attempts: locks for 15 minutes and resets counter to 0.
 */
export async function verifyPin(userId, pin) {
  const state = await db.findPinState(userId);
  if (!state) return false;

  if (state.is_locked) {
    throw new AppError(429, 'TOO_MANY_REQUESTS', 'PIN is locked due to too many failed attempts. Try again later.');
  }

  const isMatch =
    Boolean(state.ussd_pin_hash) &&
    (await bcrypt.compare(String(pin ?? ''), state.ussd_pin_hash));

  if (isMatch) {
    await db.resetPinAttempts(userId);
    return true;
  }

  const nextAttempts = (Number(state.pin_attempts) || 0) + 1;
  if (nextAttempts >= PIN_MAX_ATTEMPTS) {
    await db.lockPin(userId, PIN_LOCK_MINUTES);
  } else {
    await db.updatePinAttempts(userId, nextAttempts);
  }

  return false;
}

/**
 * Register a new producer or buyer account.
 * Works both as an Express handler (req, res) and direct call register({ body }).
 */
export async function register(req, res) {
  const { body = {} } = req ?? {};
  required(body, ['full_name', 'phone', 'role', 'region_id', 'zone_id', 'woreda_id']);

  const {
    full_name,
    phone,
    email,
    password,
    ussd_pin,
    role,
    region_id,
    zone_id,
    woreda_id,
    kebele,
    language,
    email_notifications,
    ussd_enabled,
    organization_name,
    license_no,
    farm_type,
  } = body;

  if (typeof full_name !== 'string' || !full_name.trim()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'full_name must be a non-empty string');
  }

  validatePhone(phone);

  if (!ALLOWED_REGISTER_ROLES.has(role)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'role must be producer or buyer');
  }

  const hasPassword = password !== undefined && password !== null && password !== '';
  const hasPin = ussd_pin !== undefined && ussd_pin !== null && ussd_pin !== '';
  if (!hasPassword && !hasPin) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Either password or ussd_pin is required');
  }

  let password_hash = null;
  if (hasPassword) {
    validatePassword(password, 'password');
    password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  }

  let ussd_pin_hash = null;
  if (hasPin) {
    validatePin(ussd_pin);
    ussd_pin_hash = await bcrypt.hash(String(ussd_pin), SALT_ROUNDS);
  }

  const normalizedEmail = trimOrNull(email);
  const normalizedLanguage = language ?? 'am';
  if (!ALLOWED_LANGUAGES.has(normalizedLanguage)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'language must be am or en');
  }

  let createdUser;
  try {
    createdUser = await pool.withTransaction(async (conn) => {
      const userId = await db.createUser(
        {
          full_name: full_name.trim(),
          phone,
          email: normalizedEmail,
          password_hash,
          ussd_pin_hash,
          role,
          region_id: Number(region_id),
          zone_id: Number(zone_id),
          woreda_id: Number(woreda_id),
          kebele: trimOrNull(kebele),
          language: normalizedLanguage,
          email_notifications: Boolean(email_notifications),
          ussd_enabled: ussd_enabled === undefined ? true : Boolean(ussd_enabled),
        },
        conn
      );

      if (role === 'producer') {
        await db.createProducerProfile(
          userId,
          { organization_name, license_no, farm_type },
          conn
        );
      }

      return db.findById(userId, conn);
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'CONFLICT', 'Phone or email already registered');
    }
    throw err;
  }

  const safeUser = toSafeUser(createdUser);
  if (res && typeof res.status === 'function') {
    return res.status(201).json({ data: safeUser });
  }
  return safeUser;
}

export async function login(req, res) {
  const body = req.body || {};
  required(body, ['login', 'password']);

  const user = await db.findByLoginForAuth(String(body.login).trim());
  const passwordValid =
    Boolean(user?.password_hash) &&
    (await bcrypt.compare(String(body.password), user.password_hash));

  if (!user || !passwordValid) {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid login or password');
  }

  if (user.status === 'suspended' || user.status === 'rejected') {
    throw new AppError(403, 'FORBIDDEN', `Account is ${user.status}`);
  }

  const token = jwt.sign({ id: user.user_id }, process.env.JWT_SECRET, {
    expiresIn: '1d',
  });

  return res.json({
    data: {
      token,
      user: toSafeUser(user),
    },
  });
}

export async function logout(req, res) {
  return res.json({ data: {} });
}

export async function forgotPassword(req, res) {
  const body = req.body || {};
  required(body, ['email']);

  const user = await db.findByEmail(String(body.email).trim());
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    await db.setResetToken(user.user_id, tokenHash, RESET_TOKEN_MINUTES);

    const baseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    console.log(`[Password Reset] ${baseUrl}/reset-password?token=${rawToken}`);
  }

  return res.json({ data: {} });
}

export async function resetPassword(req, res) {
  const body = req.body || {};
  required(body, ['token', 'new_password']);
  validatePassword(body.new_password, 'new_password');

  const tokenHash = hashResetToken(body.token);
  const user = await db.findByValidResetToken(tokenHash);
  if (!user) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid or expired reset token');
  }

  const passwordHash = await bcrypt.hash(body.new_password, SALT_ROUNDS);
  await db.updatePasswordAndClearReset(user.user_id, passwordHash);

  return res.json({ data: {} });
}

export async function getMe(req, res) {
  const user = await db.findById(req.user.id);
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }
  return res.json({ data: toSafeUser(user) });
}

export async function updateMe(req, res) {
  const body = req.body || {};
  const updates = {};

  if (body.full_name !== undefined) {
    if (typeof body.full_name !== 'string' || !body.full_name.trim()) {
      throw new AppError(400, 'VALIDATION_ERROR', 'full_name must be a non-empty string');
    }
    updates.full_name = body.full_name.trim();
  }

  if (body.language !== undefined) {
    if (!ALLOWED_LANGUAGES.has(body.language)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'language must be am or en');
    }
    updates.language = body.language;
  }

  if (body.email_notifications !== undefined) {
    if (typeof body.email_notifications !== 'boolean') {
      throw new AppError(400, 'VALIDATION_ERROR', 'email_notifications must be a boolean');
    }
    updates.email_notifications = body.email_notifications ? 1 : 0;
  }

  if (body.ussd_enabled !== undefined) {
    if (typeof body.ussd_enabled !== 'boolean') {
      throw new AppError(400, 'VALIDATION_ERROR', 'ussd_enabled must be a boolean');
    }
    updates.ussd_enabled = body.ussd_enabled ? 1 : 0;
  }

  if (Object.keys(updates).length > 0) {
    await db.updateUserFields(req.user.id, updates);
  }

  const updated = await db.findById(req.user.id);
  if (!updated) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  return res.json({ data: toSafeUser(updated) });
}

export async function setPin(req, res) {
  const body = req.body || {};
  required(body, ['pin']);
  validatePin(body.pin);

  const pinHash = await bcrypt.hash(String(body.pin), SALT_ROUNDS);
  await db.setPinHash(req.user.id, pinHash);

  return res.json({ data: {} });
}

export async function listUsers(req, res) {
  const status = req.query.status ? String(req.query.status).trim() : undefined;
  const role = req.query.role ? String(req.query.role).trim() : undefined;

  if (status && !ALLOWED_STATUSES.has(status)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid status filter');
  }
  if (role && !ALLOWED_ALL_ROLES.has(role)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid role filter');
  }

  const rows = await db.listUsers({ status, role });
  return res.json({ data: rows.map(toSafeUser) });
}

export async function setUserStatus(req, res) {
  const targetUserId = Number(req.params.id);
  if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid user id');
  }

  const body = req.body || {};
  required(body, ['status']);
  const { status, reason } = body;

  if (!ALLOWED_ADMIN_STATUS_UPDATES.has(status)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'status must be verified, rejected, or suspended');
  }

  if (status === 'rejected' && (typeof reason !== 'string' || !reason.trim())) {
    throw new AppError(400, 'VALIDATION_ERROR', 'reason is required when rejecting a user');
  }

  const existing = await db.findById(targetUserId);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }

  const cleanReason = status === 'verified' ? null : trimOrNull(reason);

  await db.updateUserStatus(targetUserId, status, cleanReason);

  const message =
    status === 'verified'
      ? 'Your account has been verified.'
      : status === 'rejected'
        ? `Your account was rejected: ${cleanReason}`
        : cleanReason
          ? `Your account has been suspended: ${cleanReason}`
          : 'Your account has been suspended.';

  await notify(targetUserId, 'account_status', message);
  await logAdminAction(
    req.user.id,
    `user_status_${status}`,
    cleanReason ? `user:${targetUserId}:${cleanReason}` : `user:${targetUserId}`
  );

  if (status === 'verified') {
    await listings.activatePending(targetUserId);
  }

  const updated = await db.findById(targetUserId);
  return res.json({ data: toSafeUser(updated) });
}
