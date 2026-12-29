/**
 * Authentication middleware stub.
 * Verifies bearer token and attaches user payload to req.user.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  // TODO: verify JWT token
  req.user = { id: null, role: 'guest' };
  return next();
}

module.exports = { authenticate };
