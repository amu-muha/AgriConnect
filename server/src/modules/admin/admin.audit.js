import pool from '../../config/db.js';

/**
 * Records an admin action in the audit_log table.
 * @param {number} adminId
 * @param {string} action
 * @param {string} target
 */
export async function logAdminAction(adminId, action, target) {
  await pool.query(
    'INSERT INTO audit_log (admin_id, action, target) VALUES (?, ?, ?)',
    [adminId, action, target]
  );
}
