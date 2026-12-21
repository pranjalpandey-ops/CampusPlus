const Notification = require('../models/Notification');
const { emitToUser } = require('./realtimeService');

const createNotification = async ({ userId, title, message, type = 'system', link = '/dashboard' }) => {
  try {
    const notification = await Notification.create({
      user: userId,
      title,
      message,
      type,
      link,
    });
    emitToUser(userId, 'notification:new', notification);
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error.message);
    return null;
  }
};

const notifyUsers = async ({ userIds = [], title, message, type = 'system', link = '/dashboard' }) => {
  try {
    const uniqueIds = [...new Set(userIds.filter(Boolean).map((id) => id.toString()))];
    if (uniqueIds.length === 0) return [];
    const docs = uniqueIds.map((id) => ({
      user: id,
      title,
      message,
      type,
      link,
    }));
    const created = await Notification.insertMany(docs);
    created.forEach((n) => emitToUser(n.user, 'notification:new', n));
    return created;
  } catch (error) {
    console.error('Error notifying user batch:', error.message);
    return [];
  }
};

const notifyByFilter = async ({ filter = { activeStatus: true }, title, message, type = 'system', link = '/dashboard' }) => {
  try {
    const User = require('../models/User');
    const users = await User.find(filter).select('_id');
    return await notifyUsers({
      userIds: users.map((u) => u._id),
      title,
      message,
      type,
      link,
    });
  } catch (error) {
    console.error('Error notifying filtered users:', error.message);
    return [];
  }
};

const notifyAll = async ({ title, message, type = 'system', link = '/dashboard', roles = null }) => {
  const filter = { activeStatus: true };
  if (Array.isArray(roles) && roles.length > 0 && !roles.includes('ALL')) {
    filter.role = { $in: roles };
  }
  return await notifyByFilter({ filter, title, message, type, link });
};

module.exports = { createNotification, notifyUsers, notifyByFilter, notifyAll };
