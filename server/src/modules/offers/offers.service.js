const AppError = require('../../utils/AppError');

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

exports.sendInquiry = notImplemented;
exports.getInquiries = notImplemented;
exports.makeOffer = notImplemented;
exports.getOffers = notImplemented;
exports.respondToOffer = notImplemented;
exports.getTransactions = notImplemented;
exports.getTransaction = notImplemented;
exports.setTransactionStatus = notImplemented;
exports.rateParty = notImplemented;
