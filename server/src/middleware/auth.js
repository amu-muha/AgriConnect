import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import AppError from '../utils/AppError.js';

export async function requireAuth(req, _res, next) {
  const { authorization: authHeader } = req.headers;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  const [rows] = await pool.query(
    'SELECT user_id AS id, role, status FROM users WHERE user_id = ?',
    [payload.id]
  );

  if (!rows.length) {
    throw new AppError(401, 'UNAUTHORIZED', 'User not found');
  }

  if (rows[0].status === 'suspended') {
    throw new AppError(403, 'FORBIDDEN', 'Account suspended');
  }

  req.user = { id: rows[0].id, role: rows[0].role, status: rows[0].status };
  return next();
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'Role not allowed');
    }
    return next();
  };
}
