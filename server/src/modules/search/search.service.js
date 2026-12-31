const searchDb = require('./search.db');

exports.searchListings = async (req, res) => {
  res.json({ query: req.query.q || '', results: [] });
};

