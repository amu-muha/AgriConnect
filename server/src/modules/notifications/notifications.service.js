const notificationsDb = require('./notifications.db');

exports.getNotifications = async (req, res) => {
  res.json({ notifications: [] });
};

/**
 * Temporary stub so other modules can call notify() without blocking.
 */
exports.notify = async (userId, type, message, meta = {}) => {
  console.log('[notify stub]', { userId, type, message, meta });
};
