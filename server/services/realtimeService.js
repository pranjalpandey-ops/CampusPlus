let ioInstance = null;

const setIO = (io) => {
  ioInstance = io;
};

const getIO = () => ioInstance;

const emitToUser = (userId, eventName, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(eventName, payload);
};

const emitToRole = (role, eventName, payload) => {
  if (!ioInstance || !role) return;
  ioInstance.to(`role:${role}`).emit(eventName, payload);
};

const emitToCanteen = (canteenId, eventName, payload) => {
  if (!ioInstance || !canteenId) return;
  ioInstance.to(`canteen:${canteenId.toString()}`).emit(eventName, payload);
};

const emitToClub = (clubId, eventName, payload) => {
  if (!ioInstance || !clubId) return;
  ioInstance.to(`club:${clubId.toString()}`).emit(eventName, payload);
};

const emitGlobal = (eventName, payload) => {
  if (!ioInstance) return;
  ioInstance.emit(eventName, payload);
};

module.exports = {
  setIO,
  getIO,
  emitToUser,
  emitToRole,
  emitToCanteen,
  emitToClub,
  emitGlobal,
};
