exports.getDeliveries = (req, res) => {
  res.json({ deliveries: [] });
};

exports.scheduleDelivery = (req, res) => {
  res.status(501).json({ message: 'Schedule delivery not implemented yet' });
};
