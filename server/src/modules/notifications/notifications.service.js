const notificationsDb = require('./notifications.db');

exports.getNotifications = async (req, res) => {
  res.json({ notifications: [] });
};
