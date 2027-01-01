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

const LOCATION_META = {
  region: { table: 'regions', pk: 'region_id', parentCol: null },
  zone: { table: 'zones', pk: 'zone_id', parentCol: 'region_id' },
  woreda: { table: 'woredas', pk: 'woreda_id', parentCol: 'zone_id' },
};

function mapLocationRow(type, row) {
  if (!row) return null;
  const { pk, parentCol } = LOCATION_META[type];
  return {
    id: row[pk],
    type,
    parent_id: parentCol ? row[parentCol] : null,
    name_en: row.name_en,
    name_am: row.name_am,
    active: Boolean(row.active),
  };
}

export async function listActiveLocations(type, parentId = null) {
  const { table, pk, parentCol } = LOCATION_META[type];
  const params = [];
  let where = 'WHERE active = TRUE';
  if (parentCol && parentId !== null) {
    where += ` AND ${parentCol} = ?`;
    params.push(parentId);
  }
  const [rows] = await pool.query(`SELECT * FROM ${table} ${where} ORDER BY ${pk}`, params);
  return rows.map((r) => mapLocationRow(type, r));
}

export async function findLocationById(type, id) {
  const { table, pk } = LOCATION_META[type];
  const [rows] = await pool.query(`SELECT * FROM ${table} WHERE ${pk} = ?`, [id]);
  return mapLocationRow(type, rows[0]);
}

export async function insertLocation(type, { parent_id = null, name_en, name_am }) {
  const { table, parentCol } = LOCATION_META[type];
  if (parentCol) {
    const [res] = await pool.query(
      `INSERT INTO ${table} (${parentCol}, name_en, name_am) VALUES (?, ?, ?)`,
      [parent_id, name_en, name_am]
    );
    return findLocationById(type, res.insertId);
  }
  const [res] = await pool.query(
    `INSERT INTO ${table} (name_en, name_am) VALUES (?, ?)`,
    [name_en, name_am]
  );
  return findLocationById(type, res.insertId);
}

export async function updateLocationById(type, id, fields) {
  const { table, pk } = LOCATION_META[type];
  const keys = Object.keys(fields);
  if (!keys.length) return findLocationById(type, id);
  const setSql = keys.map((k) => `${k} = ?`).join(', ');
  await pool.query(
    `UPDATE ${table} SET ${setSql} WHERE ${pk} = ?`,
    [...keys.map((k) => fields[k]), id]
  );
  return findLocationById(type, id);
}

export async function getDashboardCounts() {
  const [[userRow]] = await pool.query('SELECT COUNT(*) AS count FROM users');
  const [[listingRow]] = await pool.query(
    "SELECT COUNT(*) AS count FROM listings WHERE status = 'active'"
  );
  const [offerRows] = await pool.query(
    'SELECT status, COUNT(*) AS count FROM offers GROUP BY status'
  );
  const [txRows] = await pool.query(
    'SELECT status, COUNT(*) AS count FROM transactions GROUP BY status'
  );
  const [[ussdRow]] = await pool.query(
    "SELECT COUNT(*) AS total, SUM(CASE WHEN outcome = 'failed' THEN 1 ELSE 0 END) AS failed FROM ussd_sessions"
  );

  const offers = { offered: 0, countered: 0, accepted: 0, rejected: 0, cancelled: 0 };
  for (const r of offerRows) offers[r.status] = Number(r.count);

  const transactions = { accepted: 0, completed: 0, cancelled: 0 };
  for (const r of txRows) transactions[r.status] = Number(r.count);

  return {
    users: Number(userRow.count),
    active_listings: Number(listingRow.count),
    offers,
    transactions,
    ussd_sessions: Number(ussdRow.total || 0),
    failed_sessions: Number(ussdRow.failed || 0),
  };
}
