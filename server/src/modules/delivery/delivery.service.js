const AppError = require('../../utils/AppError');

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.createDelivery = notImplemented;
exports.getDelivery = notImplemented;
exports.updateDeliveryStatus = notImplemented;
exports.confirmDelivery = notImplemented;
