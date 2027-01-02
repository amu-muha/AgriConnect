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

function buildUpdateSet(fields) {
  const entries = Object.entries(fields);
  if (!entries.length) return null;
  return {
    setSql: entries.map(([key]) => `${key} = ?`).join(', '),
    values: entries.map(([, value]) => value),
  };
}

export async function updateCategoryById(id, fields) {
  const update = buildUpdateSet(fields);
  if (!update) return findCategoryById(id);
  await pool.query(
    `UPDATE categories SET ${update.setSql} WHERE category_id = ?`,
    [...update.values, id]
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
  const update = buildUpdateSet(fields);
  if (!update) return findUnitByCode(code);
  await pool.query(
    `UPDATE units SET ${update.setSql} WHERE unit_code = ?`,
    [...update.values, code]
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
  const update = buildUpdateSet(fields);
  if (!update) return findLocationById(type, id);
  await pool.query(
    `UPDATE ${table} SET ${update.setSql} WHERE ${pk} = ?`,
    [...update.values, id]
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
  for (const { status, count } of offerRows) offers[status] = Number(count);

  const transactions = { accepted: 0, completed: 0, cancelled: 0 };
  for (const { status, count } of txRows) transactions[status] = Number(count);

  return {
    users: Number(userRow.count),
    active_listings: Number(listingRow.count),
    offers,
    transactions,
    ussd_sessions: Number(ussdRow.total || 0),
    failed_sessions: Number(ussdRow.failed || 0),
  };
}

export async function getReportRows(type, { from, to }) {
  if (type === 'listings') {
    const df = buildDateFilter('l.created_at', from, to);
    const activeClause = df.where ? `${df.where} AND l.status = 'active'` : "WHERE l.status = 'active'";
    const [rows] = await pool.query(
      `SELECT l.listing_id, c.name_en AS category, c.name_am AS category_am,
              r.name_en AS region, r.name_am AS region_am,
              l.quantity, l.unit_code, l.expected_price, l.status, l.created_at
       FROM listings l
       JOIN categories c ON c.category_id = l.category_id
       JOIN regions r ON r.region_id = l.region_id
       ${activeClause}
       ORDER BY l.created_at DESC, l.listing_id DESC`,
      df.params
    );
    return rows;
  }

  if (type === 'transactions') {
    const df = buildDateFilter('o.created_at', from, to);
    const [rows] = await pool.query(
      `SELECT o.offer_id, o.ref_code, o.status AS offer_status, o.quantity, o.price,
              t.transaction_id, t.status AS transaction_status,
              da.status AS delivery_status, o.created_at
       FROM offers o
       LEFT JOIN transactions t ON t.offer_id = o.offer_id
       LEFT JOIN delivery_arrangements da ON da.transaction_id = t.transaction_id
       ${df.where}
       ORDER BY o.created_at DESC, o.offer_id DESC`,
      df.params
    );
    return rows;
  }

  if (type === 'prices') {
    const df = buildDateFilter('mp.price_date', from, to);
    const [rows] = await pool.query(
      `SELECT mp.price_id, c.name_en AS category, c.name_am AS category_am,
              r.name_en AS region, mp.market_name, mp.price, mp.unit_code,
              mp.price_date, mp.source
       FROM market_prices mp
       JOIN categories c ON c.category_id = mp.category_id
       JOIN regions r ON r.region_id = mp.region_id
       ${df.where}
       ORDER BY mp.price_date ASC, mp.price_id ASC`,
      df.params
    );
    return rows;
  }

  if (type === 'users') {
    const df = buildDateFilter('u.created_at', from, to);
    const [rows] = await pool.query(
      `SELECT u.role, COALESCE(r.name_en, 'Unassigned') AS region,
              COUNT(*) AS registered,
              SUM(CASE WHEN u.status = 'verified' THEN 1 ELSE 0 END) AS verified,
              SUM(CASE WHEN u.status = 'pending' THEN 1 ELSE 0 END) AS pending
       FROM users u
       LEFT JOIN regions r ON r.region_id = u.region_id
       ${df.where}
       GROUP BY u.role, r.name_en
       ORDER BY u.role, region`,
      df.params
    );
    return rows;
  }

  if (type === 'ussd') {
    const df = buildDateFilter('started_at', from, to);
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS started,
              SUM(CASE WHEN outcome = 'completed' THEN 1 ELSE 0 END) AS completed,
              SUM(CASE WHEN outcome = 'failed' THEN 1 ELSE 0 END) AS failed,
              COUNT(action_summary) AS actions
       FROM ussd_sessions
       ${df.where}`,
      df.params
    );
    const r = rows[0] ?? { started: 0, completed: 0, failed: 0, actions: 0 };
    const unitCost = Number(process.env.USSD_COST_PER_SESSION || 0);
    return [{
      started: Number(r.started ?? 0),
      completed: Number(r.completed ?? 0),
      failed: Number(r.failed ?? 0),
      actions: Number(r.actions ?? 0),
      estimated_cost: Number(r.started ?? 0) * unitCost,
    }];
  }

  if (type === 'audit') {
    const df = buildDateFilter('al.created_at', from, to);
    const [rows] = await pool.query(
      `SELECT al.log_id, al.admin_id, u.full_name AS admin_name,
              al.action, al.target, al.created_at
       FROM audit_log al
       JOIN users u ON u.user_id = al.admin_id
       ${df.where}
       ORDER BY al.created_at DESC, al.log_id DESC`,
      df.params
    );
    return rows;
  }

  if (type === 'delivery') {
    const df = buildDateFilter('da.planned_date', from, to);
    const [rows] = await pool.query(
      `SELECT da.delivery_id, da.transaction_id, da.method, da.planned_date,
              r.name_en AS region, da.status, da.updated_at
       FROM delivery_arrangements da
       JOIN transactions t ON t.transaction_id = da.transaction_id
       JOIN offers o ON o.offer_id = t.offer_id
       JOIN listings l ON l.listing_id = o.listing_id
       JOIN regions r ON r.region_id = l.region_id
       ${df.where}
       ORDER BY da.planned_date DESC, da.delivery_id DESC`,
      df.params
    );
    return rows;
  }

  return null;
}
