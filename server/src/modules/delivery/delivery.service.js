const deliveryDb = require('./delivery.db');

exports.getDeliveries = async (req, res) => {
  res.json({ deliveries: [] });
};

exports.scheduleDelivery = async (req, res) => {
  res.status(501).json({ message: 'Schedule delivery not implemented yet' });
};

