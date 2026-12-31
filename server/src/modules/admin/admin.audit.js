/**
 * Temporary stub so other modules can call logAdminAction() without blocking.
 */
exports.logAdminAction = async (adminId, action, targetType, targetId, details = {}) => {
  console.log('[logAdminAction stub]', { adminId, action, targetType, targetId, details });
};
