const AppError = require('../../utils/AppError');

exports.register = async (req, res) => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.login = async (req, res) => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};
