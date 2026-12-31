const AppError = require('../../utils/AppError');

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.createListing = notImplemented;
exports.getMyListings = notImplemented;
exports.updateListing = notImplemented;
exports.deleteListing = notImplemented;
exports.setListingStatus = notImplemented;
exports.addPhoto = notImplemented;
exports.moderateListing = notImplemented;
