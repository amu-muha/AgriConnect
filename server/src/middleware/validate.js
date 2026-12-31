const AppError = require('../utils/AppError');

exports.required = (body = {}, fields) => {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === '');
  if (missing.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Missing: ' + missing.join(', '));
  }
};

exports.positive = (value, name) => {
  if (!(Number(value) > 0)) {
    throw new AppError(400, 'VALIDATION_ERROR', name + ' must be above 0');
  }
};
