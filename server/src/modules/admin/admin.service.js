import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import AppError from '../../utils/AppError.js';
import { required } from '../../middleware/validate.js';
import { logAdminAction } from './admin.audit.js';
import * as db from './admin.db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ETHIOPIC_FONT = path.join(__dirname, 'fonts', 'NotoSansEthiopic-Regular.ttf');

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

const LOCATION_PARENT = {
  region: null,
  zone: { parentType: 'region', col: 'region_id' },
  woreda: { parentType: 'zone', col: 'zone_id' },
};

function assertLocationType(type) {
  if (!Object.prototype.hasOwnProperty.call(LOCATION_PARENT, type)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'type must be region, zone, or woreda');
  }
}

export async function getLocations({ query = {} }) {
  const type = query.type ? String(query.type).trim() : 'region';
  assertLocationType(type);
  const parentId = query.parent_id !== undefined && query.parent_id !== ''
    ? Number(query.parent_id)
    : null;
  return db.listActiveLocations(type, parentId);
}

export async function createLocation({ user, body = {} }) {
  required(body, ['type', 'name_en', 'name_am']);
  const type = String(body.type).trim();
  assertLocationType(type);

  const parentRule = LOCATION_PARENT[type];
  let parentId = null;
  if (parentRule) {
    required(body, ['parent_id']);
    parentId = Number(body.parent_id);
    const parent = await db.findLocationById(parentRule.parentType, parentId);
    if (!parent) {
      throw new AppError(404, 'NOT_FOUND', `Parent ${parentRule.parentType} not found`);
    }
  }

  const created = await db.insertLocation(type, {
    parent_id: parentId,
    name_en: String(body.name_en).trim(),
    name_am: String(body.name_am).trim(),
  });
  await logAdminAction(user.id, 'location_created', `${type}:${created.id}`);
  return created;
}

export async function updateLocation({ user, params, body = {} }) {
  required(body, ['type']);
  const type = String(body.type).trim();
  assertLocationType(type);

  const id = Number(params.id);
  const existing = await db.findLocationById(type, id);
  if (!existing) throw new AppError(404, 'NOT_FOUND', `${type} not found`);

  const updates = {};
  if (body.name_en !== undefined) updates.name_en = String(body.name_en).trim();
  if (body.name_am !== undefined) updates.name_am = String(body.name_am).trim();
  if (body.active !== undefined) updates.active = Boolean(body.active);

  const parentRule = LOCATION_PARENT[type];
  if (parentRule && body.parent_id !== undefined) {
    const parentId = Number(body.parent_id);
    const parent = await db.findLocationById(parentRule.parentType, parentId);
    if (!parent) {
      throw new AppError(404, 'NOT_FOUND', `Parent ${parentRule.parentType} not found`);
    }
    updates[parentRule.col] = parentId;
  }

  const updated = await db.updateLocationById(type, id, updates);
  await logAdminAction(user.id, 'location_updated', `${type}:${id}`);
  return updated;
}

export async function getDashboard() {
  return db.getDashboardCounts();
}

const REPORT_FORMATS = {
  listings: ['json', 'csv', 'pdf'],
  transactions: ['json', 'csv', 'pdf'],
  prices: ['json', 'pdf'],
  users: ['json', 'csv'],
  ussd: ['json', 'csv'],
  audit: ['json', 'pdf'],
  delivery: ['json', 'csv'],
};

function escapeCsvCell(val) {
  if (val === null || val === undefined) return '""';
  let str = String(val);
  if (typeof val === 'string' && /^[=+\-@]/.test(str)) {
    str = "'" + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function toCsv(rows) {
  if (!rows.length) return '\uFEFF';
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
  ];
  return '\uFEFF' + lines.join('\r\n');
}

function toPdf(type, rows) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.registerFont('Ethiopic', ETHIOPIC_FONT);
    doc.font('Helvetica').fontSize(16).text(`AgriConnect Report: ${type}`);
    doc.moveDown(0.5);

    if (!rows.length) {
      doc.font('Helvetica').fontSize(11).text('No records found.');
    } else {
      const headers = Object.keys(rows[0]);
      doc.font('Helvetica').fontSize(10).text(headers.join(' | '));
      doc.moveDown(0.3);

      for (const row of rows) {
        const line = headers.map((h) => (row[h] ?? '')).join(' | ');
        const hasEthiopic = /[\u1200-\u137F]/.test(line);
        doc.font(hasEthiopic ? 'Ethiopic' : 'Helvetica').fontSize(10).text(line);
      }
    }

    doc.end();
  });
}

export async function getReport({ params, query = {} }) {
  const type = String(params.type || '').trim();
  const allowedFormats = REPORT_FORMATS[type];
  if (!allowedFormats) {
    throw new AppError(404, 'NOT_FOUND', 'Report type not found');
  }

  const format = query.format ? String(query.format).trim().toLowerCase() : 'json';
  if (!allowedFormats.includes(format)) {
    throw new AppError(400, 'VALIDATION_ERROR', `Format ${format} is not supported for ${type} report`);
  }

  const { from, to } = parseDateRange(query);
  const rows = await db.getReportRows(type, { from, to });

  if (format === 'json') {
    return { format: 'json', body: { data: { type, rows } } };
  }

  if (format === 'csv') {
    return { format: 'csv', body: toCsv(rows) };
  }

  const pdfBuffer = await toPdf(type, rows);
  return { format: 'pdf', body: pdfBuffer };
}
