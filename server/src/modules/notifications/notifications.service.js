import AppError from '../../utils/AppError.js';

const notImplemented = async () => {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Not built yet');
};

export const getNotifications = notImplemented;
export const markRead = notImplemented;

/**
 * Temporary console stub so other modules are not blocked.
 */
export async function notify(userId, type, message, conn = null) {
  console.log('[notify stub]', { userId, type, message, hasConn: Boolean(conn) });
}
