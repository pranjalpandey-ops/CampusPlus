const ActivityLog = require('../models/ActivityLog');
const { emitToRole } = require('./realtimeService');

const logActivity = async ({
  actor,
  action,
  module = 'SYSTEM',
  targetModel = '',
  targetId = '',
  summary,
  status = 'SUCCESS',
  metadata = {},
}) => {
  try {
    const entry = await ActivityLog.create({
      actor: actor?._id || actor?.id || undefined,
      actorName: actor?.name || 'System',
      actorEmail: actor?.email || 'system@campusplus.edu',
      actorRole: actor?.role || 'system',
      action,
      module,
      targetModel,
      targetId: targetId ? String(targetId) : '',
      summary,
      status,
      metadata,
    });
    emitToRole('super_admin', 'audit:new', entry);
    return entry;
  } catch (error) {
    console.warn('Activity log skip:', error.message);
    return null;
  }
};

module.exports = { logActivity };
