const Update = require('../models/Update');
const { notifyAll } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');
const { emitGlobal } = require('../services/realtimeService');

// @desc   Get all active campus updates
// @route  GET /api/updates
const getUpdates = async (req, res) => {
  try {
    const { category, search } = req.query;
    const now = new Date();
    const query = {
      expiresAt: { $gt: now },
    };

    if (category && category !== 'All') {
      query.category = { $regex: category, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { organizationName: { $regex: search, $options: 'i' } },
      ];
    }

    const updates = await Update.find(query).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: updates.length, updates });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create new campus update (Super Admin Only, with targeted role notifications)
// @route  POST /api/updates
const createUpdate = async (req, res) => {
  try {
    const {
      title,
      description,
      organizationName,
      category,
      image,
      attachmentUrl,
      targetRoles,
      expiryDays = 60,
    } = req.body;

    const expiresAt = new Date(Date.now() + Number(expiryDays) * 24 * 60 * 60 * 1000);

    const update = await Update.create({
      title,
      content: description || title,
      description,
      createdBy: req.user._id,
      authorName: req.user.name,
      organizationName: organizationName || 'CAMPUS SUPER ADMIN',
      category: (category || 'ACADEMIC').toUpperCase(),
      image,
      attachmentUrl: attachmentUrl || '',
      expiresAt,
    });

    await notifyAll({
      roles: Array.isArray(targetRoles) && targetRoles.length > 0 ? targetRoles : null,
      title: `📢 ${update.organizationName}: ${title}`,
      message: (description || title).slice(0, 120),
      type: 'urgent',
      link: '/updates',
    });

    await logActivity({
      actor: req.user,
      action: 'OFFICIAL_UPDATE_PUBLISHED',
      module: 'ADMIN',
      targetModel: 'Update',
      targetId: update._id,
      summary: `Published college-wide update: '${title}'`,
    });

    emitGlobal('update:new', update);

    return res.status(201).json({
      success: true,
      message: 'Campus update broadcasted and notifications dispatched!',
      update,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Give kudos / congratulate on update
const toggleKudos = async (req, res) => {
  try {
    const update = await Update.findById(req.params.id);
    if (!update) return res.status(404).json({ success: false, message: 'Update not found' });

    const userId = req.user._id;
    const hasGivenKudos = (update.kudosUsers || []).some((u) => u.toString() === userId.toString());

    if (hasGivenKudos) {
      update.kudosUsers = update.kudosUsers.filter((u) => u.toString() !== userId.toString());
      update.kudosCount = Math.max(0, update.kudosCount - 1);
    } else {
      update.kudosUsers = [...(update.kudosUsers || []), userId];
      update.kudosCount += 1;
    }

    await update.save();
    return res.status(200).json({ success: true, kudosCount: update.kudosCount, hasKudos: !hasGivenKudos });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete update (Super Admin Only)
const deleteUpdate = async (req, res) => {
  try {
    const deleted = await Update.findByIdAndDelete(req.params.id);
    if (deleted) {
      await logActivity({
        actor: req.user,
        action: 'UPDATE_DELETED',
        module: 'ADMIN',
        targetModel: 'Update',
        targetId: req.params.id,
        summary: `Deleted update: '${deleted.title}'`,
      });
    }
    return res.status(200).json({ success: true, message: 'Update removed' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getUpdates,
  createUpdate,
  toggleKudos,
  deleteUpdate,
};
