const AppError = require('../../utils/AppError');

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.searchListings = notImplemented;
exports.getListingDetails = notImplemented;
exports.getFavorites = notImplemented;
exports.addFavorite = notImplemented;
exports.removeFavorite = notImplemented;
exports.getAlerts = notImplemented;
exports.createAlert = notImplemented;
exports.cancelAlert = notImplemented;
