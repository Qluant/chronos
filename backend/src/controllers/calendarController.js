const Calendar = require('../models/Calendar');
const Event = require('../models/Event');
const User = require('../models/User');
const { sendCalendarShareNotice } = require('../utils/emailService');

const getUserCalendarRole = (calendar, userId) => {
  const targetId = String(userId);
  if (String(calendar.owner._id || calendar.owner) === targetId) {
    return 'owner';
  }
  const sharedEntry = (calendar.sharedWith || []).find(
    (entry) => String(entry.user._id || entry.user) === targetId
  );
  return sharedEntry ? sharedEntry.role : null;
};

const getCalendars = async (req, res, next) => {
  try {
    const calendars = await Calendar.find({
      $or: [
        { owner: req.user._id },
        { 'sharedWith.user': req.user._id }
      ]
    })
      .populate('owner', 'name email')
      .populate('sharedWith.user', 'name email')
      .sort({ isDefault: -1, createdAt: 1 });

    return res.status(200).json({ calendars });
  } catch (err) {
    return next(err);
  }
};

const createCalendar = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;
    const calendar = await Calendar.create({
      name,
      description: description || '',
      color: color || '#10b981',
      owner: req.user._id,
      isDefault: false,
      isVisible: true
    });

    const populated = await Calendar.findById(calendar._id)
      .populate('owner', 'name email')
      .populate('sharedWith.user', 'name email');

    return res.status(201).json({ calendar: populated });
  } catch (err) {
    return next(err);
  }
};

const updateCalendar = async (req, res, next) => {
  try {
    const calendar = await Calendar.findById(req.params.id);
    if (!calendar) {
      return res.status(404).json({ error: 'Calendar not found' });
    }

    const role = getUserCalendarRole(calendar, req.user._id);
    if (!role) {
      return res.status(403).json({ error: 'Access denied to this calendar' });
    }

    if (role !== 'owner') {
      if (req.body.myColor !== undefined) {
        const entry = calendar.sharedWith.find(
          (item) => String(item.user) === String(req.user._id)
        );
        if (entry) {
          entry.color = req.body.myColor;
          await calendar.save();
          const populated = await Calendar.findById(calendar._id)
            .populate('owner', 'name email')
            .populate('sharedWith.user', 'name email');
          return res.status(200).json({ calendar: populated });
        }
      }
      return res.status(403).json({ error: 'Only the calendar owner can modify calendar settings' });
    }

    const { name, description, color, isVisible } = req.body;
    if (calendar.isDefault && isVisible === false) {
      return res.status(400).json({ error: 'Main calendar cannot be hidden' });
    }

    if (name !== undefined) {
      calendar.name = name;
    }
    if (description !== undefined) {
      calendar.description = description;
    }
    if (color !== undefined) {
      calendar.color = color;
    }
    if (isVisible !== undefined) {
      calendar.isVisible = Boolean(isVisible);
    }

    await calendar.save();

    const populated = await Calendar.findById(calendar._id)
      .populate('owner', 'name email')
      .populate('sharedWith.user', 'name email');

    return res.status(200).json({ calendar: populated });
  } catch (err) {
    return next(err);
  }
};

const deleteCalendar = async (req, res, next) => {
  try {
    const calendar = await Calendar.findById(req.params.id);
    if (!calendar) {
      return res.status(404).json({ error: 'Calendar not found' });
    }

    if (String(calendar.owner) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Only the calendar owner can delete this calendar' });
    }

    if (calendar.isDefault) {
      return res.status(400).json({ error: 'Main calendar cannot be deleted' });
    }

    await Event.deleteMany({ calendarId: calendar._id });
    await Calendar.deleteOne({ _id: calendar._id });

    return res.status(200).json({ message: 'Calendar deleted successfully', id: calendar._id });
  } catch (err) {
    return next(err);
  }
};

const shareCalendar = async (req, res, next) => {
  try {
    const { email, role = 'editor', color = '#10b981' } = req.body;
    const calendar = await Calendar.findById(req.params.id);
    if (!calendar) {
      return res.status(404).json({ error: 'Calendar not found' });
    }

    if (String(calendar.owner) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Only the calendar owner can share this calendar' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const targetUser = await User.findOne({ email: normalizedEmail });
    if (!targetUser) {
      return res.status(404).json({ error: 'No registered user found with that email' });
    }

    if (String(targetUser._id) === String(req.user._id)) {
      return res.status(400).json({ error: 'You cannot share a calendar with yourself' });
    }

    const existingIndex = calendar.sharedWith.findIndex(
      (entry) => String(entry.user) === String(targetUser._id)
    );

    if (existingIndex >= 0) {
      calendar.sharedWith[existingIndex].role = role;
      calendar.sharedWith[existingIndex].color = color;
    } else {
      calendar.sharedWith.push({
        user: targetUser._id,
        role,
        color
      });
    }

    await calendar.save();
    await sendCalendarShareNotice({
      calendar,
      owner: req.user,
      targetEmail: targetUser.email
    });

    const populated = await Calendar.findById(calendar._id)
      .populate('owner', 'name email')
      .populate('sharedWith.user', 'name email');

    return res.status(200).json({ calendar: populated });
  } catch (err) {
    return next(err);
  }
};

const removeCollaborator = async (req, res, next) => {
  try {
    const calendar = await Calendar.findById(req.params.id);
    if (!calendar) {
      return res.status(404).json({ error: 'Calendar not found' });
    }

    const isOwner = String(calendar.owner) === String(req.user._id);
    const isSelfLeave = String(req.params.userId) === String(req.user._id);
    if (!isOwner && !isSelfLeave) {
      return res.status(403).json({ error: 'Not authorized to remove this collaborator' });
    }

    calendar.sharedWith = calendar.sharedWith.filter(
      (entry) => String(entry.user) !== String(req.params.userId)
    );
    await calendar.save();

    const populated = await Calendar.findById(calendar._id)
      .populate('owner', 'name email')
      .populate('sharedWith.user', 'name email');

    return res.status(200).json({ calendar: populated });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getCalendars,
  createCalendar,
  updateCalendar,
  deleteCalendar,
  shareCalendar,
  removeCollaborator,
  getUserCalendarRole
};
