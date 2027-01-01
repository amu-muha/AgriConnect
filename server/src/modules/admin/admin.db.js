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
