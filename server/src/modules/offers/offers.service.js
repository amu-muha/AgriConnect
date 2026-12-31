import AppError from '../../utils/AppError.js';

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const sendInquiry = notImplemented;
export const getInquiries = notImplemented;
export const makeOffer = notImplemented;
export const getOffers = notImplemented;
export const respondToOffer = notImplemented;
export const getTransactions = notImplemented;
export const getTransaction = notImplemented;
export const setTransactionStatus = notImplemented;
export const rateParty = notImplemented;
