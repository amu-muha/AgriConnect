const AppError = require('../../utils/AppError');

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.getCategories = notImplemented;
exports.getUnits = notImplemented;
exports.getLocations = notImplemented;
exports.createCategory = notImplemented;
exports.createUnit = notImplemented;
exports.createLocation = notImplemented;
exports.updateCategory = notImplemented;
exports.updateUnit = notImplemented;
exports.updateLocation = notImplemented;
exports.getDashboard = notImplemented;
exports.getReport = notImplemented;
exports.getAuditLog = notImplemented;
