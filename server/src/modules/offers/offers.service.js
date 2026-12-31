const offersDb = require('./offers.db');

exports.getOffers = async (req, res) => {
  res.json({ offers: [] });
};

exports.createOffer = async (req, res) => {
  res.status(501).json({ message: 'Create offer not implemented yet' });
};

