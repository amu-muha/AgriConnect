import AppError from '../../utils/AppError.js';

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const getCurrentPrices = notImplemented;
export const getPriceHistory = notImplemented;
export const createPrice = notImplemented;
export const updatePrice = notImplemented;
