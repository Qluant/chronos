const Calendar = require('../models/Calendar');
const Event = require('../models/Event');
const { getUserCalendarRole } = require('./calendarController');
const {
  sendEventInvitations,
  sendEventReminderEmail,
  getNotificationHistory
} = require('../utils/emailService');

const DEFAULT_ARRANGEMENT_MS = 60 * 60 * 1000;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeAttendees = (attendees) => {
  if (!Array.isArray(attendees)) {
    return [];
  }
  const seen = new Set();
  const result = [];
  for (const item of attendees) {
    const rawEmail = typeof item === 'string' ? item : item && item.email;
    const email = rawEmail ? String(rawEmail).trim().toLowerCase() : '';
    if (email && email.includes('@') && !seen.has(email)) {
      seen.add(email);
      result.push({
        email,
        status: typeof item === 'object' && item.status ? item.status : 'invited'
      });
    }
  }
  return result;
};

const isUserInvitedToEvent = (event, userEmail) => {
  if (!event || !userEmail) {
    return false;
  }
  const normalized = String(userEmail).trim().toLowerCase();
  return (event.attendees || []).some((item) => item.email === normalized);
};

const resolveDefaultEndDate = (type, startDate, endDate) => {
  if (endDate) {
    return new Date(endDate);
  }
  if (type === 'arrangement') {
    return new Date(startDate.getTime() + DEFAULT_ARRANGEMENT_MS);
  }
  return new Date(startDate.getTime());
};

const resolveEventColor = (requestedColor, calendar, user) => {
  if (requestedColor) {
    return requestedColor;
  }
  if (String(calendar.owner) !== String(user._id)) {
    const sharedEntry = (calendar.sharedWith || []).find(
      (entry) => String(entry.user) === String(user._id)
    );
    if (sharedEntry && sharedEntry.color) {
      return sharedEntry.color;
    }
  }
  return calendar.color || user.defaultEventColor || '#3b82f6';
};

const getEvents = async (req, res, next) => {
  try {
    const userEmail = String(req.user.email || '').trim().toLowerCase();
    const accessibleCalendars = await Calendar.find({
      $or: [
        { owner: req.user._id },
        { 'sharedWith.user': req.user._id }
      ]
    }).select('_id');

    const accessibleIds = accessibleCalendars.map((cal) => String(cal._id));
    const { startDate, endDate, calendarId, calendarIds, type, search, status } = req.query;
    let targetCalendarIds = accessibleIds;

    if (calendarIds) {
      const requested = String(calendarIds).split(',').map((id) => id.trim()).filter(Boolean);
      targetCalendarIds = accessibleIds.filter((id) => requested.includes(id));
    } else if (calendarId) {
      targetCalendarIds = accessibleIds.filter((id) => id === String(calendarId).trim());
    }

    const accessConditions = [];
    if (targetCalendarIds.length > 0) {
      accessConditions.push({ calendarId: { $in: targetCalendarIds } });
    }
    if (!calendarId && !calendarIds && userEmail) {
      accessConditions.push({
        attendees: {
          $elemMatch: {
            email: userEmail,
            status: { $ne: 'declined' }
          }
        }
      });
    }

    if (accessConditions.length === 0) {
      return res.status(200).json({ events: [] });
    }

    const filterParts = [{ $or: accessConditions }];

    if (type) {
      const types = String(type).split(',').map((item) => item.trim()).filter(Boolean);
      if (types.length > 0) {
        filterParts.push({ type: { $in: types } });
      }
    }

    if (status) {
      filterParts.push({ status });
    }

    if (startDate || endDate) {
      const dateCond = {};
      if (endDate) {
        dateCond.startDate = { $lte: new Date(endDate) };
      }
      if (startDate) {
        dateCond.endDate = { $gte: new Date(startDate) };
      }
      filterParts.push(dateCond);
    }

    if (search && String(search).trim()) {
      const safePattern = new RegExp(escapeRegex(String(search).trim()), 'i');
      filterParts.push({
        $or: [
          { title: safePattern },
          { description: safePattern },
          { location: safePattern }
        ]
      });
    }

    const finalFilter = filterParts.length === 1 ? filterParts[0] : { $and: filterParts };

    const events = await Event.find(finalFilter)
      .populate('calendarId', 'name color isDefault')
      .populate('creatorId', 'name email')
      .sort({ startDate: 1 });

    return res.status(200).json({ events });
  } catch (err) {
    return next(err);
  }
};

const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      calendarId,
      type = 'arrangement',
      startDate,
      endDate,
      allDay = false,
      color,
      location,
      status = 'pending',
      priority = 'medium',
      remindMinutesBefore = 15,
      attendees
    } = req.body;

    let targetCalendar = null;
    if (calendarId) {
      targetCalendar = await Calendar.findById(calendarId);
    } else {
      targetCalendar = await Calendar.findOne({ owner: req.user._id, isDefault: true });
    }

    if (!targetCalendar) {
      return res.status(404).json({ error: 'Calendar not found' });
    }

    const role = getUserCalendarRole(targetCalendar, req.user._id);
    if (!role || role === 'viewer') {
      return res.status(403).json({ error: 'You do not have permission to create events in this calendar' });
    }

    const parsedStart = new Date(startDate);
    if (Number.isNaN(parsedStart.getTime())) {
      return res.status(400).json({ error: 'Invalid start date' });
    }

    const parsedEnd = resolveDefaultEndDate(type, parsedStart, endDate);
    if (Number.isNaN(parsedEnd.getTime()) || parsedEnd < parsedStart) {
      return res.status(400).json({ error: 'End date must be equal to or after start date' });
    }

    const normalizedAttendees = normalizeAttendees(attendees);
    const eventColor = resolveEventColor(color, targetCalendar, req.user);

    const event = await Event.create({
      title,
      description: description || '',
      calendarId: targetCalendar._id,
      creatorId: req.user._id,
      type,
      startDate: parsedStart,
      endDate: parsedEnd,
      allDay: Boolean(allDay),
      color: eventColor,
      location: location || '',
      status,
      priority,
      remindMinutesBefore,
      attendees: normalizedAttendees
    });

    if (normalizedAttendees.length > 0) {
      await sendEventInvitations({
        event,
        inviter: req.user,
        emails: normalizedAttendees.map((item) => item.email)
      });
    }

    const populated = await Event.findById(event._id)
      .populate('calendarId', 'name color isDefault')
      .populate('creatorId', 'name email');

    return res.status(201).json({ event: populated });
  } catch (err) {
    return next(err);
  }
};

const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('calendarId', 'name color isDefault owner sharedWith')
      .populate('creatorId', 'name email');

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const role = event.calendarId ? getUserCalendarRole(event.calendarId, req.user._id) : null;
    const isInvited = isUserInvitedToEvent(event, req.user.email);
    if (!role && !isInvited) {
      return res.status(403).json({ error: 'Access denied to this event' });
    }

    return res.status(200).json({ event });
  } catch (err) {
    return next(err);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const calendar = await Calendar.findById(event.calendarId);
    if (!calendar) {
      return res.status(404).json({ error: 'Parent calendar not found' });
    }

    const role = getUserCalendarRole(calendar, req.user._id);
    if (!role || role === 'viewer') {
      return res.status(403).json({ error: 'You do not have permission to edit this event' });
    }

    const {
      title,
      description,
      calendarId,
      type,
      startDate,
      endDate,
      allDay,
      color,
      location,
      status,
      priority,
      remindMinutesBefore,
      attendees
    } = req.body;

    if (calendarId && String(calendarId) !== String(event.calendarId)) {
      const nextCalendar = await Calendar.findById(calendarId);
      if (!nextCalendar) {
        return res.status(404).json({ error: 'Target calendar not found' });
      }
      const nextRole = getUserCalendarRole(nextCalendar, req.user._id);
      if (!nextRole || nextRole === 'viewer') {
        return res.status(403).json({ error: 'No write permission on target calendar' });
      }
      event.calendarId = nextCalendar._id;
    }

    if (title !== undefined) {
      event.title = title;
    }
    if (description !== undefined) {
      event.description = description;
    }
    if (type !== undefined) {
      event.type = type;
    }
    if (startDate !== undefined) {
      event.startDate = new Date(startDate);
      event.reminderEmailSent = false;
    }
    if (endDate !== undefined) {
      event.endDate = new Date(endDate);
    } else if (startDate !== undefined && event.endDate < event.startDate) {
      event.endDate = resolveDefaultEndDate(event.type, event.startDate, null);
    }

    if (event.endDate < event.startDate) {
      return res.status(400).json({ error: 'End date must be equal to or after start date' });
    }

    if (allDay !== undefined) {
      event.allDay = Boolean(allDay);
    }
    if (color !== undefined) {
      event.color = color;
    }
    if (location !== undefined) {
      event.location = location;
    }
    if (status !== undefined) {
      event.status = status;
    }
    if (priority !== undefined) {
      event.priority = priority;
    }
    if (remindMinutesBefore !== undefined) {
      event.remindMinutesBefore = remindMinutesBefore;
      event.reminderEmailSent = false;
    }

    if (attendees !== undefined) {
      const previousEmails = new Set(event.attendees.map((item) => item.email));
      const updatedAttendees = normalizeAttendees(attendees);
      event.attendees = updatedAttendees;
      const newEmails = updatedAttendees
        .map((item) => item.email)
        .filter((email) => !previousEmails.has(email));
      if (newEmails.length > 0) {
        await sendEventInvitations({
          event,
          inviter: req.user,
          emails: newEmails
        });
      }
    }

    await event.save();

    const populated = await Event.findById(event._id)
      .populate('calendarId', 'name color isDefault')
      .populate('creatorId', 'name email');

    return res.status(200).json({ event: populated });
  } catch (err) {
    return next(err);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const calendar = await Calendar.findById(event.calendarId);
    if (!calendar) {
      return res.status(404).json({ error: 'Parent calendar not found' });
    }

    const role = getUserCalendarRole(calendar, req.user._id);
    const isCreator = String(event.creatorId) === String(req.user._id);

    if (role !== 'owner' && !(role === 'editor' && isCreator)) {
      return res.status(403).json({
        error: 'Only the calendar owner or event creator can delete this event'
      });
    }

    await Event.deleteOne({ _id: event._id });
    return res.status(200).json({ message: 'Event deleted successfully', id: event._id });
  } catch (err) {
    return next(err);
  }
};

const inviteToEvent = async (req, res, next) => {
  try {
    const { emails } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const calendar = await Calendar.findById(event.calendarId);
    const role = calendar ? getUserCalendarRole(calendar, req.user._id) : null;
    if (!role || role === 'viewer') {
      return res.status(403).json({ error: 'You do not have permission to invite guests to this event' });
    }

    const existingEmails = new Set(event.attendees.map((item) => item.email));
    const additions = normalizeAttendees(emails).filter((item) => !existingEmails.has(item.email));

    if (additions.length > 0) {
      event.attendees.push(...additions);
      await event.save();
    }

    const invitedRecords = await sendEventInvitations({
      event,
      inviter: req.user,
      emails: additions.map((item) => item.email)
    });

    const populated = await Event.findById(event._id)
      .populate('calendarId', 'name color isDefault')
      .populate('creatorId', 'name email');

    return res.status(200).json({
      event: populated,
      invitationsSent: invitedRecords.length
    });
  } catch (err) {
    return next(err);
  }
};

const getInvitations = async (req, res, next) => {
  try {
    const userEmail = String(req.user.email || '').trim().toLowerCase();
    const events = await Event.find({ 'attendees.email': userEmail })
      .populate('calendarId', 'name color isDefault')
      .populate('creatorId', 'name email')
      .sort({ startDate: 1 });

    return res.status(200).json({ invitations: events });
  } catch (err) {
    return next(err);
  }
};

const respondToInvitation = async (req, res, next) => {
  try {
    const { status } = req.body;
    const userEmail = String(req.user.email || '').trim().toLowerCase();
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const attendee = (event.attendees || []).find((item) => item.email === userEmail);
    if (!attendee) {
      return res.status(403).json({ error: 'You are not invited to this event' });
    }

    attendee.status = status;
    await event.save();

    const populated = await Event.findById(event._id)
      .populate('calendarId', 'name color isDefault')
      .populate('creatorId', 'name email');

    return res.status(200).json({ event: populated });
  } catch (err) {
    return next(err);
  }
};

const sendReminderEmailNow = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const calendar = await Calendar.findById(event.calendarId);
    const role = calendar ? getUserCalendarRole(calendar, req.user._id) : null;
    const isInvited = isUserInvitedToEvent(event, req.user.email);
    if (!role && !isInvited) {
      return res.status(403).json({ error: 'Access denied to this event' });
    }

    const record = await sendEventReminderEmail({
      event,
      recipientEmail: req.user.email
    });

    return res.status(200).json({ notification: record });
  } catch (err) {
    return next(err);
  }
};

const addEventNote = async (req, res, next) => {
  try {
    const { text } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const calendar = await Calendar.findById(event.calendarId);
    const role = calendar ? getUserCalendarRole(calendar, req.user._id) : null;
    const isInvited = isUserInvitedToEvent(event, req.user.email);
    if (!role && !isInvited) {
      return res.status(403).json({ error: 'You do not have access to this event' });
    }

    event.notes.push({
      author: req.user._id,
      authorName: req.user.name,
      text: String(text).trim()
    });
    await event.save();

    const populated = await Event.findById(event._id)
      .populate('calendarId', 'name color isDefault')
      .populate('creatorId', 'name email');

    return res.status(201).json({ event: populated });
  } catch (err) {
    return next(err);
  }
};

const getOutboxNotifications = async (req, res) => {
  const userEmail = String(req.user.email).toLowerCase();
  const history = getNotificationHistory().filter(
    (item) => item.from === userEmail || item.to === userEmail
  );
  return res.status(200).json({ notifications: history.reverse() });
};

module.exports = {
  getEvents,
  createEvent,
  getEventById,
  updateEvent,
  deleteEvent,
  inviteToEvent,
  getInvitations,
  respondToInvitation,
  sendReminderEmailNow,
  addEventNote,
  getOutboxNotifications,
  resolveDefaultEndDate
};
