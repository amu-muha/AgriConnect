exports.getAll = (req, res) => {
  res.json({ listings: [] });
};

exports.create = (req, res) => {
  res.status(501).json({ message: 'Create listing not implemented yet' });
};
