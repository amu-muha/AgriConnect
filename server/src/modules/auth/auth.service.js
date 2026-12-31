import AppError from '../../utils/AppError.js';

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const register = notImplemented;
export const login = notImplemented;
export const logout = notImplemented;
export const forgotPassword = notImplemented;
export const resetPassword = notImplemented;
export const getMe = notImplemented;
export const updateMe = notImplemented;
export const setPin = notImplemented;
export const listUsers = notImplemented;
export const setUserStatus = notImplemented;
