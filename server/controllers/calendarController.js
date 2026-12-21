const AcademicCalendar = require('../models/AcademicCalendar');
const { notifyAll, notifyByFilter } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');
const { emitGlobal } = require('../services/realtimeService');

// @desc   Get academic calendar entries visible to user's role
// @route  GET /api/calendar
const getCalendarEvents = async (req, res) => {
  try {
    const { type, month, year, mine } = req.query;
    const query = {};
    if (type && type !== 'ALL') {
      query.type = type;
    }
    if (mine === 'true' && req.user) {
      query.createdBy = req.user._id;
    }
    if (month && year) {
      const m = Number(month) - 1;
      const y = Number(year);
      const start = new Date(y, m, 1);
      const end = new Date(y, m + 1, 0, 23, 59, 59);
      query.date = { $gte: start, $lte: end };
    }
    const events = await AcademicCalendar.find(query)
      .populate('createdBy', 'name role branch')
      .sort({ date: 1, startTime: 1 });
    return res.status(200).json({ success: true, events, entries: events });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create calendar entry (Super Admin, Librarian, Club Admin, Teacher for Lectures)
// @route  POST /api/calendar
const createCalendarEvent = async (req, res) => {
  try {
    const {
      title,
      type,
      date,
      endDate,
      startTime,
      endTime,
      venue,
      description,
      subject,
      department,
      facultyName,
      broadcast,
    } = req.body;
    if (!title || !date) {
      return res.status(400).json({ success: false, message: 'Title and date are required' });
    }

    const isTeacher = req.user.role === 'teacher';
    const resolvedType = isTeacher ? 'LECTURE' : (type || 'ANNOUNCEMENT');

    const entry = await AcademicCalendar.create({
      title,
      type: resolvedType,
      subject: subject || (isTeacher ? title : ''),
      department: department || req.user.branch || 'All Departments',
      facultyName: facultyName || (isTeacher ? req.user.name : ''),
      date: new Date(date),
      endDate: endDate ? new Date(endDate) : undefined,
      startTime: startTime || '',
      endTime: endTime || '',
      venue: venue || (isTeacher ? 'Lecture Hall' : 'Campus Wide'),
      description: description || '',
      targetRoles:
        resolvedType === 'LECTURE'
          ? ['student', 'teacher', 'super_admin']
          : ['student', 'teacher', 'librarian', 'canteen_owner', 'club_admin', 'super_admin'],
      createdBy: req.user._id,
    });

    await logActivity({
      actor: req.user,
      action: resolvedType === 'LECTURE' ? 'LECTURE_SCHEDULED' : 'CALENDAR_EVENT_ADDED',
      module: 'CALENDAR',
      targetModel: 'AcademicCalendar',
      targetId: entry._id,
      summary: `${resolvedType === 'LECTURE' ? 'Scheduled lecture' : `Added ${resolvedType} calendar entry`}: ${entry.title}`,
    });

    if (broadcast !== false) {
      if (resolvedType === 'LECTURE') {
        await notifyByFilter({
          filter: { role: 'student', activeStatus: true },
          title: `🎓 New Lecture Scheduled: ${entry.title}`,
          message: `${entry.facultyName || req.user.name} scheduled ${entry.title} on ${new Date(entry.date).toLocaleDateString('en-GB')}${entry.startTime ? ` at ${entry.startTime}` : ''}${entry.venue ? ` (${entry.venue})` : ''}.`,
          type: 'event',
          link: '/calendar',
        });
      } else {
        await notifyAll({
          title: `📅 Campus Calendar: ${entry.title}`,
          message: `${entry.type.replace('_', ' ')} scheduled for ${new Date(entry.date).toLocaleDateString('en-GB')}${entry.venue ? ` at ${entry.venue}` : ''}.`,
          type: entry.type === 'LIBRARY_SCHEDULE' ? 'library' : 'event',
          link: '/calendar',
        });
      }
    }

    const populated = await AcademicCalendar.findById(entry._id).populate('createdBy', 'name role branch');
    emitGlobal('calendar:updated', populated || entry);
    return res.status(201).json({ success: true, message: resolvedType === 'LECTURE' ? 'Lecture scheduled' : 'Calendar event saved', event: populated || entry });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete calendar entry
// @route  DELETE /api/calendar/:id
const deleteCalendarEvent = async (req, res) => {
  try {
    const entry = await AcademicCalendar.findById(req.params.id);
    if (!entry) return res.status(404).json({ success: false, message: 'Calendar event not found' });

    if (req.user.role === 'teacher') {
      if (entry.type !== 'LECTURE' || String(entry.createdBy) !== String(req.user._id)) {
        return res.status(403).json({
          success: false,
          message: 'Teachers can only cancel lectures they scheduled.',
        });
      }
    }

    await AcademicCalendar.findByIdAndDelete(req.params.id);

    await logActivity({
      actor: req.user,
      action: entry.type === 'LECTURE' ? 'LECTURE_CANCELLED' : 'CALENDAR_EVENT_DELETED',
      module: 'CALENDAR',
      targetModel: 'AcademicCalendar',
      targetId: req.params.id,
      summary: `Removed ${entry.type === 'LECTURE' ? 'lecture' : 'calendar entry'}: ${entry.title}`,
    });

    emitGlobal('calendar:updated', { deletedId: req.params.id });
    return res.status(200).json({ success: true, message: entry.type === 'LECTURE' ? 'Lecture cancelled' : 'Calendar event removed' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getCalendarEvents, createCalendarEvent, deleteCalendarEvent };
