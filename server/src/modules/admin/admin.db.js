import pool from '../../config/db.js';

function buildDateFilter(column, from, to) {
  const clauses = [];
  const params = [];
  if (from) {
    clauses.push(`DATE(${column}) >= ?`);
    params.push(from);
  }
  if (to) {
    clauses.push(`DATE(${column}) <= ?`);
    params.push(to);
  }
  return {
    where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

export async function listAuditLogs({ from, to, limit, offset }) {
  const { where, params } = buildDateFilter('created_at', from, to);
  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM audit_log ${where}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT log_id, admin_id, action, target, created_at
     FROM audit_log ${where}
     ORDER BY created_at DESC, log_id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total: Number(countRows[0].total) };
}

function normalizeActive(row) {
  return row ? { ...row, active: Boolean(row.active) } : null;
}

export async function listActiveCategories() {
  const [rows] = await pool.query(
    'SELECT category_id, name_en, name_am, parent_id, active FROM categories WHERE active = TRUE ORDER BY category_id'
  );
  return rows.map(normalizeActive);
}

export async function findCategoryById(id) {
  const [rows] = await pool.query(
    'SELECT category_id, name_en, name_am, parent_id, active FROM categories WHERE category_id = ?',
    [id]
  );
  return normalizeActive(rows[0]);
}

export async function insertCategory({ name_en, name_am, parent_id = null }) {
  const [result] = await pool.query(
    'INSERT INTO categories (name_en, name_am, parent_id) VALUES (?, ?, ?)',
    [name_en, name_am, parent_id]
  );
  return findCategoryById(result.insertId);
}

export async function updateCategoryById(id, fields) {
  const keys = Object.keys(fields);
  if (!keys.length) return findCategoryById(id);
  const setSql = keys.map((k) => `${k} = ?`).join(', ');
  await pool.query(
    `UPDATE categories SET ${setSql} WHERE category_id = ?`,
    [...keys.map((k) => fields[k]), id]
  );
  return findCategoryById(id);
}

export async function listActiveUnits() {
  const [rows] = await pool.query(
    'SELECT unit_code, name_en, name_am, active FROM units WHERE active = TRUE ORDER BY unit_code'
  );
  return rows.map(normalizeActive);
}

export async function findUnitByCode(code) {
  const [rows] = await pool.query(
    'SELECT unit_code, name_en, name_am, active FROM units WHERE unit_code = ?',
    [code]
  );
  return normalizeActive(rows[0]);
}

export async function insertUnit({ unit_code, name_en, name_am }) {
  await pool.query(
    'INSERT INTO units (unit_code, name_en, name_am) VALUES (?, ?, ?)',
    [unit_code, name_en, name_am]
  );
  return findUnitByCode(unit_code);
}

export async function updateUnitByCode(code, fields) {
  const keys = Object.keys(fields);
  if (!keys.length) return findUnitByCode(code);
  const setSql = keys.map((k) => `${k} = ?`).join(', ');
  await pool.query(
    `UPDATE units SET ${setSql} WHERE unit_code = ?`,
    [...keys.map((k) => fields[k]), code]
  );
  return findUnitByCode(code);
}
