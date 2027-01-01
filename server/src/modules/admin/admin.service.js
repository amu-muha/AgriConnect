import AppError from '../../utils/AppError.js';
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

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const getCategories = notImplemented;
export const getUnits = notImplemented;
export const getLocations = notImplemented;
export const createCategory = notImplemented;
export const createUnit = notImplemented;
export const createLocation = notImplemented;
export const updateCategory = notImplemented;
export const updateUnit = notImplemented;
export const updateLocation = notImplemented;
export const getDashboard = notImplemented;
export const getReport = notImplemented;
