const cron = require('node-cron');
const Update = require('../models/Update');
const LibraryTransaction = require('../models/LibraryTransaction');
const { createNotification } = require('./notificationService');
const { acquireDistributedLock, releaseDistributedLock } = require('./cacheService');

const initCronJobs = () => {
  // Run everyday at midnight (or every 30 minutes in development) to clean up expired updates
  cron.schedule('*/30 * * * *', async () => {
    const lockKey = 'lock:cron:expired-updates-cleanup';
    const lockToken = await acquireDistributedLock(lockKey, 120);
    if (!lockToken) return;
    try {
      const now = new Date();
      const result = await Update.deleteMany({ expiresAt: { $lte: now } });
      if (result.deletedCount > 0) {
        console.log(`🧹 Auto-cleanup: Removed ${result.deletedCount} expired campus updates.`);
      }
    } catch (err) {
      console.error('Error during expired updates cleanup:', err.message);
    } finally {
      await releaseDistributedLock(lockKey, lockToken);
    }
  });

  // Check for library due dates and send notifications
  cron.schedule('0 9 * * *', async () => {
    const lockKey = 'lock:cron:library-due-reminders';
    const lockToken = await acquireDistributedLock(lockKey, 300);
    if (!lockToken) return;
    try {
      const now = new Date();
      const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      
      const dueTransactions = await LibraryTransaction.find({
        status: 'ISSUED',
        dueDate: { $lte: threeDaysFromNow },
      }).populate('book user');

      for (const tx of dueTransactions) {
        if (tx.user) {
          const diffDays = Math.ceil((new Date(tx.dueDate) - now) / (1000 * 60 * 60 * 24));
          const msg = diffDays <= 0
            ? `Your book '${tx.book?.title}' is overdue! Please return or renew to avoid fines.`
            : `Your book '${tx.book?.title}' is due in ${diffDays} day(s).`;
          
          await createNotification({
            userId: tx.user._id,
            title: diffDays <= 0 ? '📚 Book Overdue Alert' : '📚 Book Due Soon',
            message: msg,
            type: 'library',
            link: '/library',
          });
        }
      }
    } catch (err) {
      console.error('Error checking library due dates:', err.message);
    } finally {
      await releaseDistributedLock(lockKey, lockToken);
    }
  });

  console.log('⏰ Scheduled Cron Automation active: Auto-Expiry Cleanup & Library Due Watchers.');
};

module.exports = { initCronJobs };
