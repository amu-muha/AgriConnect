exports.searchListings = (req, res) => {
  res.json({ query: req.query.q || '', results: [] });
};
