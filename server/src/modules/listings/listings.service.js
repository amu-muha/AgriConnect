const listingsDb = require('./listings.db');

exports.getAll = async (req, res) => {
  res.json({ listings: [] });
};

exports.create = async (req, res) => {
  res.status(501).json({ message: 'Create listing not implemented yet' });
};

