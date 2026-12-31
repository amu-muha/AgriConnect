const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const AppError = require('../utils/AppError');

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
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
  } catch (err) {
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

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'Role not allowed');
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
