import AppError from '../../utils/AppError.js';
import { required } from '../../middleware/validate.js';
import { logAdminAction } from './admin.audit.js';
import * as db from './admin.db.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value) {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function parseDateRange(query = {}) {
  const from = query.from ? String(query.from).trim() : null;
  const to = query.to ? String(query.to).trim() : null;
  if (from && !isValidDateString(from)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid from date');
  }
  if (to && !isValidDateString(to)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid to date');
  }
  if (from && to && from > to) {
    throw new AppError(400, 'VALIDATION_ERROR', 'from date cannot be after to date');
  }
  return { from, to };
}

function parsePagination(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const rawLimit = Number(query.limit) || 20;
  const limit = Math.min(50, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export async function getAuditLog({ query }) {
  const { from, to } = parseDateRange(query);
  const { page, limit, offset } = parsePagination(query);
  const { rows, total } = await db.listAuditLogs({ from, to, limit, offset });
  return { data: rows, meta: { page, limit, total } };
}

export async function getCategories() {
  return db.listActiveCategories();
}

export async function createCategory({ user, body = {} }) {
  required(body, ['name_en', 'name_am']);
  const parentId = body.parent_id !== undefined && body.parent_id !== null && body.parent_id !== ''
    ? Number(body.parent_id)
    : null;

  if (parentId !== null) {
    const parent = await db.findCategoryById(parentId);
    if (!parent) throw new AppError(404, 'NOT_FOUND', 'Parent category not found');
  }

  const created = await db.insertCategory({
    name_en: String(body.name_en).trim(),
    name_am: String(body.name_am).trim(),
    parent_id: parentId,
  });
  await logAdminAction(user.id, 'category_created', `category:${created.category_id}`);
  return created;
}

export async function updateCategory({ user, params, body = {} }) {
  const id = Number(params.id);
  const existing = await db.findCategoryById(id);
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Category not found');

  const updates = {};
  if (body.name_en !== undefined) updates.name_en = String(body.name_en).trim();
  if (body.name_am !== undefined) updates.name_am = String(body.name_am).trim();
  if (body.active !== undefined) updates.active = Boolean(body.active);
  if (body.parent_id !== undefined) {
    if (body.parent_id === null || body.parent_id === '') {
      updates.parent_id = null;
    } else {
      const parentId = Number(body.parent_id);
      if (parentId === id) throw new AppError(400, 'VALIDATION_ERROR', 'Category cannot be its own parent');
      const parent = await db.findCategoryById(parentId);
      if (!parent) throw new AppError(404, 'NOT_FOUND', 'Parent category not found');
      updates.parent_id = parentId;
    }
  }

  const updated = await db.updateCategoryById(id, updates);
  await logAdminAction(user.id, 'category_updated', `category:${id}`);
  return updated;
}

export async function getUnits() {
  return db.listActiveUnits();
}

export async function createUnit({ user, body = {} }) {
  required(body, ['unit_code', 'name_en', 'name_am']);
  const code = String(body.unit_code).trim();
  const created = await db.insertUnit({
    unit_code: code,
    name_en: String(body.name_en).trim(),
    name_am: String(body.name_am).trim(),
  });
  await logAdminAction(user.id, 'unit_created', `unit:${created.unit_code}`);
  return created;
}

export async function updateUnit({ user, params, body = {} }) {
  const code = String(params.id).trim();
  const existing = await db.findUnitByCode(code);
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Unit not found');

  const updates = {};
  if (body.name_en !== undefined) updates.name_en = String(body.name_en).trim();
  if (body.name_am !== undefined) updates.name_am = String(body.name_am).trim();
  if (body.active !== undefined) updates.active = Boolean(body.active);

  const updated = await db.updateUnitByCode(code, updates);
  await logAdminAction(user.id, 'unit_updated', `unit:${code}`);
  return updated;
}

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const getLocations = notImplemented;
export const createLocation = notImplemented;
export const updateLocation = notImplemented;
export const getDashboard = notImplemented;
export const getReport = notImplemented;
