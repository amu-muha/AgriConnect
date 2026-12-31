import AppError from '../../utils/AppError.js';

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const createListing = notImplemented;
export const getMyListings = notImplemented;
export const updateListing = notImplemented;
export const deleteListing = notImplemented;
export const setListingStatus = notImplemented;
export const addPhoto = notImplemented;
export const moderateListing = notImplemented;
