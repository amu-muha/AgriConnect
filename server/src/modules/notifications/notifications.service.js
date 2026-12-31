const AppError = require('../../utils/AppError');

exports.getNotifications = async (req, res) => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Notifications not built yet');
};

/**
 * Temporary console stub so other modules are not blocked.
 */
exports.notify = async (userId, type, message, conn = null) => {
  console.log('[notify stub]', { userId, type, message, hasConn: Boolean(conn) });
};
