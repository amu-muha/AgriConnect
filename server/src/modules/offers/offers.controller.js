exports.getOffers = (req, res) => {
  res.json({ offers: [] });
};

exports.createOffer = (req, res) => {
  res.status(501).json({ message: 'Create offer not implemented yet' });
};
