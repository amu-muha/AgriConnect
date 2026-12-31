const AppError = require('../../utils/AppError');

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.getCurrentPrices = notImplemented;
exports.getPriceHistory = notImplemented;
exports.createPrice = notImplemented;
exports.updatePrice = notImplemented;
