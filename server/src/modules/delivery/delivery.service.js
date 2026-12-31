import AppError from '../../utils/AppError.js';

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const createDelivery = notImplemented;
export const getDelivery = notImplemented;
export const updateDeliveryStatus = notImplemented;
export const confirmDelivery = notImplemented;
