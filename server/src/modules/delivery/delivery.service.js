import pool from '../../config/db.js';
import AppError from '../../utils/AppError.js';
import * as db from './delivery.db.js';

function fail(status, code, message) {
  throw new AppError(status, code, message);
}
function invalid(message) {
  fail(400, 'VALIDATION_ERROR', message);
}
function idFrom(value) {
  if ((typeof value !== 'string' && typeof value !== 'number') ||
      !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) ||
      Number(value) < 1 || Number(value) > 2147483647) invalid('Invalid transaction id');
  return Number(value);
}
function text(value, name, max, optional = false) {
  if (optional && (value === undefined || value === null || value === '')) return null;
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) invalid(`Invalid ${name}`);
  return value.trim();
}
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) invalid('Invalid planned_date');
  const parsed = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value ||
      value < '1000-01-01') invalid('Invalid planned_date');
  return value;
}
function send(res, data, status = 200) {
  return res ? res.status(status).json({ data }) : { data };
}
async function participant(id, userId, connection, lock = false) {
  const transaction = await db.transactionForParticipant(id, userId, connection, lock);
  if (!transaction) fail(404, 'NOT_FOUND', 'Transaction not found');
  return transaction;
}
function requireAccepted(transaction) {
  if (transaction.status !== 'accepted') fail(409, 'CONFLICT', 'Transaction is not active');
}
function withRole(delivery, transaction, userId) {
  return { ...delivery, viewer_role: Number(transaction.buyer_id) === Number(userId) ? 'buyer' : 'producer' };
}
async function existing(id, connection) {
  const delivery = await db.findDelivery(id, connection);
  if (!delivery) fail(404, 'NOT_FOUND', 'Delivery not found');
  return delivery;
}

export async function createDelivery({ params, user, body = {} }, res) {
  const id = idFrom(params.id);
  const details = {
    method: text(body?.method, 'method', 30),
    delivery_location: text(body?.delivery_location, 'delivery_location', 200),
    planned_date: date(body?.planned_date),
    note: text(body?.note, 'note', 500, true),
  };
  const result = await pool.withTransaction(async (connection) => {
    const transaction = await participant(id, user.id, connection, true);
    requireAccepted(transaction);
    if (await db.findDelivery(id, connection)) fail(409, 'CONFLICT', 'Delivery already exists');
    return withRole(await db.insertDelivery(id, user.id, details, connection), transaction, user.id);
  });
  return send(res, result, 201);
}

export async function getDelivery({ params, user }, res) {
  const id = idFrom(params.id);
  const transaction = await participant(id, user.id, pool);
  return send(res, withRole(await existing(id, pool), transaction, user.id));
}

// Producers advance the arrangement. Buyers confirm receipt through the confirm endpoint.
const nextStatuses = {
  planned: ['ready', 'issue_reported'],
  ready: ['in_transit', 'issue_reported'],
  in_transit: ['delivered', 'issue_reported'],
  delivered: ['issue_reported'],
  issue_reported: ['planned', 'ready', 'in_transit', 'delivered'],
};

export async function updateDeliveryStatus({ params, user, body = {} }, res) {
  const id = idFrom(params.id);
  const status = text(body?.status, 'status', 30);
  if (!['planned', 'ready', 'in_transit', 'delivered', 'issue_reported'].includes(status)) invalid('Invalid status');
  const issueNote = status === 'issue_reported' ? text(body?.issue_note, 'issue_note', 500) : null;
  const result = await pool.withTransaction(async (connection) => {
    const transaction = await participant(id, user.id, connection, true);
    if (Number(transaction.producer_id) !== Number(user.id)) fail(403, 'FORBIDDEN', 'Producer required');
    requireAccepted(transaction);
    const delivery = await existing(id, connection);
    if (!nextStatuses[delivery.status]?.includes(status)) fail(409, 'CONFLICT', 'Invalid delivery status transition');
    return withRole(await db.setDeliveryStatus(id, user.id, status, issueNote, connection), transaction, user.id);
  });
  return send(res, result);
}

export async function confirmDelivery({ params, user }, res) {
  const id = idFrom(params.id);
  const result = await pool.withTransaction(async (connection) => {
    const transaction = await participant(id, user.id, connection, true);
    if (Number(transaction.buyer_id) !== Number(user.id)) fail(403, 'FORBIDDEN', 'Buyer required');
    requireAccepted(transaction);
    const delivery = await existing(id, connection);
    if (delivery.status !== 'delivered') fail(409, 'CONFLICT', 'Delivery must be delivered before confirmation');
    return withRole(await db.setDeliveryStatus(id, user.id, 'received', null, connection), transaction, user.id);
  });
  return send(res, result);
}
