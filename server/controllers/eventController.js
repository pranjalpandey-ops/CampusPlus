const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const { createNotification } = require('../services/notificationService');
const { parsePagination } = require('../utils/pagination');

// @desc   Get events with status/category filters & pagination
// @route  GET /api/events
const getEvents = async (req, res) => {
  try {
    const { status, category, search } = req.query;
    const { limit, skip, buildMeta } = parsePagination(req.query, { defaultLimit: 50 });
    const query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (category && category !== 'All' && category !== 'All Tracks') {
      query.category = { $regex: category, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { clubName: { $regex: search, $options: 'i' } },
        { venue: { $regex: search, $options: 'i' } },
      ];
    }

    const [events, total] = await Promise.all([
      Event.find(query).sort({ eventDate: 1 }).skip(skip).limit(limit),
      Event.countDocuments(query),
    ]);

    let myRegistrations = [];
    if (req.user) {
      const regs = await EventRegistration.find({ user: req.user._id }).select('event');
      myRegistrations = regs.map((r) => r.event.toString());
    }

    const formatted = events.map((ev) => {
      const isRegistered = myRegistrations.includes(ev._id.toString());
      const availableSeats = Math.max(0, ev.capacity - ev.registeredCount);
      const percentFull = ev.capacity > 0 ? Math.min(100, Math.round((ev.registeredCount / ev.capacity) * 100)) : 0;

      return {
        ...ev.toObject(),
        isRegistered,
        availableSeats,
        percentFull,
      };
    });

    return res.status(200).json({
      success: true,
      count: formatted.length,
      pagination: buildMeta(total),
      events: formatted,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Register for an event with atomic seat reservation & duplicate prevention
// @route  POST /api/events/:id/register
const registerForEvent = async (req, res) => {
  try {
    const existingReg = await EventRegistration.findOne({
      event: req.params.id,
      user: req.user._id,
    });

    if (existingReg) {
      return res.status(400).json({ success: false, message: 'You have already registered for this event' });
    }

    // Atomic seat increment only if registeredCount < capacity
    const event = await Event.findOneAndUpdate(
      {
        _id: req.params.id,
        $expr: { $lt: ['$registeredCount', '$capacity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!event) {
      const checkEvent = await Event.findById(req.params.id);
      if (!checkEvent) return res.status(404).json({ success: false, message: 'Event not found' });
      return res.status(400).json({ success: false, message: 'Event is fully booked. Registration closed.' });
    }

    let registration;
    try {
      registration = await EventRegistration.create({
        event: event._id,
        user: req.user._id,
        status: 'CONFIRMED',
      });
    } catch (dupErr) {
      // Compensate atomic seat counter if unique index triggers on concurrent duplicate request
      await Event.findByIdAndUpdate(event._id, { $inc: { registeredCount: -1 } });
      if (dupErr.code === 11000) {
        return res.status(400).json({ success: false, message: 'You have already registered for this event' });
      }
      throw dupErr;
    }

    await createNotification({
      userId: req.user._id,
      title: '🎟️ Event Pass Confirmed',
      message: `You are confirmed for '${event.title}' at ${event.venue}. Pass ID: ${registration.qrTicket}`,
      type: 'event',
      link: '/events',
    });

    return res.status(201).json({
      success: true,
      message: 'Registration confirmed! Digital Pass generated.',
      registration,
      registeredCount: event.registeredCount,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create event (Club Admin / Super Admin)
// @route  POST /api/events
const createEvent = async (req, res) => {
  try {
    const event = await Event.create({
      ...req.body,
      organizer: req.user._id,
    });
    return res.status(201).json({ success: true, message: 'Event published', event });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update event
// @route  PUT /api/events/:id
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
    return res.status(200).json({ success: true, message: 'Event updated', event });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete event
// @route  DELETE /api/events/:id
const deleteEvent = async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Event cancelled and removed' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getEvents,
  registerForEvent,
  createEvent,
  updateEvent,
  deleteEvent,
};
