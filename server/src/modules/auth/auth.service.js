const AppError = require('../../utils/AppError');

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.register = notImplemented;
exports.login = notImplemented;
exports.logout = notImplemented;
exports.forgotPassword = notImplemented;
exports.resetPassword = notImplemented;
exports.getMe = notImplemented;
exports.updateMe = notImplemented;
exports.setPin = notImplemented;
exports.listUsers = notImplemented;
exports.setUserStatus = notImplemented;
