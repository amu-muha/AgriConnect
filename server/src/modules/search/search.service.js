import AppError from '../../utils/AppError.js';

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const searchListings = notImplemented;
export const getListingDetails = notImplemented;
export const getFavorites = notImplemented;
export const addFavorite = notImplemented;
export const removeFavorite = notImplemented;
export const getAlerts = notImplemented;
export const createAlert = notImplemented;
export const cancelAlert = notImplemented;
