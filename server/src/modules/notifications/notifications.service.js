const AppError = require('../../utils/AppError');

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.getNotifications = notImplemented;
exports.markRead = notImplemented;

/**
 * Temporary console stub so other modules are not blocked.
 */
exports.notify = async (userId, type, message, conn = null) => {
  console.log('[notify stub]', { userId, type, message, hasConn: Boolean(conn) });
};
