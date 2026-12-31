import AppError from '../../utils/AppError.js';

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const getCategories = notImplemented;
export const getUnits = notImplemented;
export const getLocations = notImplemented;
export const createCategory = notImplemented;
export const createUnit = notImplemented;
export const createLocation = notImplemented;
export const updateCategory = notImplemented;
export const updateUnit = notImplemented;
export const updateLocation = notImplemented;
export const getDashboard = notImplemented;
export const getReport = notImplemented;
export const getAuditLog = notImplemented;
