const adminDb = require('./admin.db');

exports.getOverview = async (req, res) => {
  res.json({ status: 'ok', metrics: {} });
};

