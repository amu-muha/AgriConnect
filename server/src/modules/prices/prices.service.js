const pricesDb = require('./prices.db');

exports.getPrices = async (req, res) => {
  res.json({ prices: [] });
};

