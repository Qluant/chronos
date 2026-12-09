import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Check, CheckCircle2, Edit3, Mail, MailPlus, Trash2, XCircle } from 'lucide-react';
import Modal from '../common/Modal';
import FormInput from '../common/FormInput';
import {
  createEvent,
  deleteEvent,
  inviteToEvent,
  respondToInvitation,
  sendEventReminderEmailNow,
  updateEvent
} from '../../store/slices/eventSlice';
import { closeEventModal, openEditModal, showToast } from '../../store/slices/uiSlice';
import { formatDateTimeLocal, formatTime } from '../../utils/dateUtils';

const COLOR_PRESETS = ['#2563eb', '#10b981', '#8b5cf6', '#ef4444', '#f59e0b', '#ec4899'];

const resolveUserCalendarColor = (calendar, userId) => {
  if (!calendar) {
    return '#2563eb';
  }
  const ownerId = calendar.owner?._id || calendar.owner;
  if (String(ownerId) === String(userId)) {
    return calendar.color || '#2563eb';
  }
  const share = (calendar.sharedWith || []).find(
    (entry) => String(entry.user?._id || entry.user) === String(userId)
  );
  return share?.color || calendar.color || '#10b981';
};

const buildInitialForm = (mode, initialDate, defaultType, event, defaultCalendar, userId) => {
  if ((mode === 'edit' || mode === 'view') && event) {
    return {
      title: event.title || '',
      description: event.description || '',
      calendarId: event.calendarId?._id || event.calendarId || defaultCalendar?._id || '',
      type: event.type || 'arrangement',
      startDate: formatDateTimeLocal(event.startDate),
      endDate: formatDateTimeLocal(event.endDate || event.startDate),
      allDay: Boolean(event.allDay),
      color: event.color || '#2563eb',
      location: event.location || '',
      status: event.status || 'pending',
      priority: event.priority || 'medium',
      remindMinutesBefore: event.remindMinutesBefore ?? 15,
      attendeesText: (event.attendees || []).map((item) => item.email).join(', ')
    };
  }

  const start = initialDate ? new Date(initialDate) : new Date();
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    title: '',
    description: '',
    calendarId: defaultCalendar?._id || '',
    type: defaultType || 'arrangement',
    startDate: formatDateTimeLocal(start),
    endDate: formatDateTimeLocal(end),
    allDay: false,
    color: resolveUserCalendarColor(defaultCalendar, userId),
    location: '',
    status: 'pending',
    priority: 'medium',
    remindMinutesBefore: 15,
    attendeesText: ''
  };
};

function EventModalBody({
  mode,
  initialDate,
  defaultType,
  event,
  writableCalendars,
  calendars,
  user,
  onClose,
  extraViewSection = null
}) {
  const dispatch = useDispatch();
  const defaultCalendar = writableCalendars[0] || null;
  const [form, setForm] = useState(() =>
    buildInitialForm(mode, initialDate, defaultType, event, defaultCalendar, user?.id)
  );
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');

  const handleStartChange = (value) => {
    const nextStart = new Date(value);
    if (form.type === 'arrangement' && !Number.isNaN(nextStart.getTime())) {
      const nextEnd = new Date(nextStart.getTime() + 60 * 60 * 1000);
      setForm((prev) => ({
        ...prev,
        startDate: value,
        endDate: formatDateTimeLocal(nextEnd)
      }));
    } else {
      setForm((prev) => ({ ...prev, startDate: value }));
    }
  };

  const handleCalendarChange = (nextCalendarId) => {
    const target = writableCalendars.find((item) => item._id === nextCalendarId);
    setForm((prev) => ({
      ...prev,
      calendarId: nextCalendarId,
      color: resolveUserCalendarColor(target, user?.id)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim()) {
      setFormError('Event title is required');
      return;
    }

    const startObj = new Date(form.startDate);
    const endObj = form.type === 'arrangement' ? new Date(form.endDate) : startObj;
    if (Number.isNaN(startObj.getTime())) {
      setFormError('Please provide a valid start date');
      return;
    }
    if (form.type === 'arrangement' && (Number.isNaN(endObj.getTime()) || endObj < startObj)) {
      setFormError('End time must be after start time');
      return;
    }

    const attendees = form.attendeesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      calendarId: form.calendarId || defaultCalendar?._id,
      type: form.type,
      startDate: startObj.toISOString(),
      endDate: endObj.toISOString(),
      allDay: form.allDay,
      color: form.color,
      location: form.location.trim(),
      status: form.status,
      priority: form.priority,
      remindMinutesBefore: Number(form.remindMinutesBefore) || 0,
      attendees
    };

    setSubmitting(true);
    if (mode === 'edit' && event) {
      const res = await dispatch(updateEvent({ id: event._id, updates: payload }));
      setSubmitting(false);
      if (updateEvent.fulfilled.match(res)) {
        dispatch(showToast({ type: 'success', message: 'Event updated' }));
        onClose();
      } else {
        setFormError(res.payload || 'Failed to update event');
      }
    } else {
      const res = await dispatch(createEvent(payload));
      setSubmitting(false);
      if (createEvent.fulfilled.match(res)) {
        dispatch(showToast({ type: 'success', message: 'Event created' }));
        onClose();
      } else {
        setFormError(res.payload || 'Failed to create event');
      }
    }
  };

  const handleDelete = async () => {
    if (!event?._id) {
      return;
    }
    const res = await dispatch(deleteEvent(event._id));
    if (deleteEvent.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: 'Event deleted' }));
      onClose();
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Unable to delete event' }));
    }
  };

  const handleToggleTaskStatus = async () => {
    if (!event?._id) {
      return;
    }
    const nextStatus = event.status === 'completed' ? 'pending' : 'completed';
    const res = await dispatch(updateEvent({ id: event._id, updates: { status: nextStatus } }));
    if (updateEvent.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: `Task marked as ${nextStatus}` }));
    }
  };

  const handleQuickInvite = async (e) => {
    e.preventDefault();
    const cleaned = inviteEmail.trim();
    if (!cleaned || !cleaned.includes('@')) {
      dispatch(showToast({ type: 'error', message: 'Please enter a valid email address' }));
      return;
    }
    const res = await dispatch(
      inviteToEvent({ id: event._id, emails: [cleaned] })
    );
    if (inviteToEvent.fulfilled.match(res)) {
      setInviteEmail('');
      dispatch(showToast({ type: 'success', message: 'Event invitation sent' }));
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Failed to invite guest' }));
    }
  };

  const handleRespond = async (status) => {
    const res = await dispatch(respondToInvitation({ id: event._id, status }));
    if (respondToInvitation.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: `Invitation ${status}` }));
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Failed to update response' }));
    }
  };

  const handleSendReminderEmail = async () => {
    const res = await dispatch(sendEventReminderEmailNow(event._id));
    if (sendEventReminderEmailNow.fulfilled.match(res)) {
      const note = res.payload;
      dispatch(
        showToast({
          type: 'success',
          message: note?.delivered
            ? 'Reminder email sent'
            : 'Reminder email queued in Email Previews'
        })
      );
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Failed to send reminder email' }));
    }
  };

  const canModifyEvent = () => {
    if (!event || event.isHoliday) {
      return false;
    }
    const parentCal = calendars.find(
      (c) => String(c._id) === String(event.calendarId?._id || event.calendarId)
    );
    if (!parentCal) {
      return false;
    }
    if (String(parentCal.owner?._id || parentCal.owner) === String(user?.id)) {
      return true;
    }
    const share = (parentCal.sharedWith || []).find(
      (entry) => String(entry.user?._id || entry.user) === String(user?.id)
    );
    return share && share.role === 'editor';
  };

  const canDeleteEvent = () => {
    if (!canModifyEvent()) {
      return false;
    }
    const parentCal = calendars.find(
      (c) => String(c._id) === String(event.calendarId?._id || event.calendarId)
    );
    const isCalOwner = String(parentCal?.owner?._id || parentCal?.owner) === String(user?.id);
    const isCreator = String(event?.creatorId?._id || event?.creatorId) === String(user?.id);
    return isCalOwner || isCreator;
  };

  const userEmail = String(user?.email || '').trim().toLowerCase();
  const myAttendeeEntry = event && !event.isHoliday
    ? (event.attendees || []).find((item) => item.email === userEmail)
    : null;

  if (mode === 'view' && event) {
    return (
      <div>
        <div className="detail-row">
          <span className="detail-label">Title</span>
          <strong style={{ fontSize: 16 }}>{event.title}</strong>
        </div>

        <div className="detail-row">
          <span className="detail-label">Category</span>
          <span style={{ textTransform: 'capitalize' }}>{event.type}</span>
        </div>

        <div className="detail-row">
          <span className="detail-label">Schedule</span>
          <span>
            {event.isHoliday || event.allDay
              ? new Date(event.startDate).toLocaleDateString()
              : `${new Date(event.startDate).toLocaleDateString()} · ${formatTime(event.startDate)} - ${formatTime(event.endDate)}`}
          </span>
        </div>

        {event.calendarId?.name ? (
          <div className="detail-row">
            <span className="detail-label">Calendar</span>
            <span>{event.calendarId.name}</span>
          </div>
        ) : null}

        {event.creatorId?.name ? (
          <div className="detail-row">
            <span className="detail-label">Created By</span>
            <span>
              {event.creatorId.name} ({event.creatorId.email})
            </span>
          </div>
        ) : null}

        {event.location ? (
          <div className="detail-row">
            <span className="detail-label">Location</span>
            <span>{event.location}</span>
          </div>
        ) : null}

        {event.type === 'task' ? (
          <div className="detail-row">
            <span className="detail-label">Task Status &amp; Priority</span>
            <span style={{ textTransform: 'capitalize' }}>
              {event.status} · {event.priority} priority
            </span>
          </div>
        ) : null}

        {event.type === 'reminder' ? (
          <div className="detail-row">
            <span className="detail-label">Alert</span>
            <span>{event.remindMinutesBefore || 0} minutes before</span>
          </div>
        ) : null}

        {event.description ? (
          <div className="detail-row">
            <span className="detail-label">Description</span>
            <span>{event.description}</span>
          </div>
        ) : null}

        {event.attendees && event.attendees.length > 0 ? (
          <div className="detail-row">
            <span className="detail-label">Shared With / Invited Guests</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {event.attendees.map((item) => (
                <span key={item.email} className="badge-subtle">
                  {item.email} ({item.status})
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {myAttendeeEntry ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Your invitation status: <strong style={{ textTransform: 'capitalize' }}>{myAttendeeEntry.status}</strong>
            </span>
            {myAttendeeEntry.status !== 'accepted' ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleRespond('accepted')}
              >
                <Check size={14} />
                Accept
              </button>
            ) : null}
            {myAttendeeEntry.status !== 'declined' ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleRespond('declined')}
              >
                <XCircle size={14} />
                Decline
              </button>
            ) : null}
          </div>
        ) : null}

        {!event.isHoliday && canModifyEvent() ? (
          <form
            onSubmit={handleQuickInvite}
            style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}
          >
            <input
              type="email"
              className="form-input"
              placeholder="Share event / invite by email..."
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary btn-sm">
              <MailPlus size={14} />
              Invite
            </button>
          </form>
        ) : null}

        {extraViewSection}

        {!event.isHoliday ? (
          <div className="detail-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleSendReminderEmail}
            >
              <Mail size={15} />
              Email Reminder
            </button>
            {event.type === 'task' && canModifyEvent() ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleToggleTaskStatus}
              >
                <CheckCircle2 size={15} />
                {event.status === 'completed' ? 'Mark Pending' : 'Mark Complete'}
              </button>
            ) : null}
            {canModifyEvent() ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => dispatch(openEditModal(event))}
              >
                <Edit3 size={15} />
                Edit
              </button>
            ) : null}
            {canDeleteEvent() ? (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleDelete}
              >
                <Trash2 size={15} />
                Delete
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError ? (
        <div className="alert alert-error" role="alert">
          {formError}
        </div>
      ) : null}

      <FormInput
        id="modal-event-title"
        label="Title"
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
        placeholder="Meeting, deadline, or reminder..."
        required
      />

      <div className="form-grid-2">
        <div className="form-field">
          <label className="form-label" htmlFor="modal-event-type">Category</label>
          <select
            id="modal-event-type"
            className="form-select"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option value="arrangement">Arrangement</option>
            <option value="reminder">Reminder</option>
            <option value="task">Task</option>
          </select>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="modal-event-calendar">Calendar</label>
          <select
            id="modal-event-calendar"
            className="form-select"
            value={form.calendarId}
            onChange={(e) => handleCalendarChange(e.target.value)}
          >
            {writableCalendars.map((cal) => (
              <option key={cal._id} value={cal._id}>
                {cal.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid-2">
        <FormInput
          id="modal-event-start"
          label="Start Date & Time"
          type="datetime-local"
          value={form.startDate}
          onChange={(e) => handleStartChange(e.target.value)}
          required
        />

        {form.type === 'arrangement' ? (
          <FormInput
            id="modal-event-end"
            label="End Date & Time"
            type="datetime-local"
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            required
          />
        ) : null}
      </div>

      <div className="form-field">
        <label className="sidebar-checkbox-label">
          <input
            type="checkbox"
            checked={form.allDay}
            onChange={(e) => setForm({ ...form, allDay: e.target.checked })}
          />
          <span>All day event</span>
        </label>
      </div>

      {form.type === 'arrangement' ? (
        <FormInput
          id="modal-event-location"
          label="Location"
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
          placeholder="Room 302 or Zoom link"
        />
      ) : null}

      <FormInput
        id="modal-event-attendees"
        label="Share Event / Invite Friends (comma-separated emails)"
        value={form.attendeesText}
        onChange={(e) => setForm({ ...form, attendeesText: e.target.value })}
        placeholder="alex@example.com, sam@example.com"
      />

      {form.type === 'task' ? (
        <div className="form-grid-2">
          <div className="form-field">
            <label className="form-label" htmlFor="modal-task-priority">Priority</label>
            <select
              id="modal-task-priority"
              className="form-select"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="modal-task-status">Status</label>
            <select
              id="modal-task-status"
              className="form-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      ) : null}

      {form.type === 'reminder' ? (
        <FormInput
          id="modal-remind-before"
          label="Remind Minutes Before"
          type="number"
          value={form.remindMinutesBefore}
          onChange={(e) => setForm({ ...form, remindMinutesBefore: e.target.value })}
        />
      ) : null}

      <div className="form-field">
        <label className="form-label">Color</label>
        <div className="color-swatches">
          {COLOR_PRESETS.map((hex) => (
            <button
              key={hex}
              type="button"
              className={`color-swatch-btn ${form.color === hex ? 'selected' : ''}`}
              style={{ backgroundColor: hex }}
              onClick={() => setForm({ ...form, color: hex })}
              aria-label={`Select color ${hex}`}
            />
          ))}
        </div>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="modal-event-desc">Description</label>
        <textarea
          id="modal-event-desc"
          rows={3}
          className="form-textarea"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Optional notes or details"
        />
      </div>

      <div className="detail-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Create Event'}
        </button>
      </div>
    </form>
  );
}

function EventModal({ renderExtraView }) {
  const dispatch = useDispatch();
  const { eventModal } = useSelector((state) => state.ui);
  const { calendars } = useSelector((state) => state.calendars);
  const { events, invitations } = useSelector((state) => state.events);
  const { user } = useSelector((state) => state.auth);
  const { isOpen, mode, initialDate, defaultType, event } = eventModal;
  const liveEvent = event
    ? (events.find((item) => item._id === event._id)
      || invitations.find((item) => item._id === event._id)
      || event)
    : null;

  const writableCalendars = calendars.filter((cal) => {
    const ownerId = cal.owner?._id || cal.owner;
    if (String(ownerId) === String(user?.id)) {
      return true;
    }
    const share = (cal.sharedWith || []).find(
      (entry) => String(entry.user?._id || entry.user) === String(user?.id)
    );
    return share && share.role === 'editor';
  });

  const handleClose = () => {
    dispatch(closeEventModal());
  };

  const getModalTitle = () => {
    if (mode === 'view') {
      return liveEvent?.isHoliday ? 'National Holiday' : 'Event Details';
    }
    if (mode === 'edit') {
      return 'Edit Event';
    }
    return 'Quick Create Event';
  };

  const bodyKey = `${mode}-${liveEvent?._id || ''}-${initialDate || ''}-${defaultType || 'arrangement'}`;

  return (
    <Modal isOpen={isOpen} title={getModalTitle()} onClose={handleClose}>
      {isOpen ? (
        <EventModalBody
          key={bodyKey}
          mode={mode}
          initialDate={initialDate}
          defaultType={defaultType}
          event={liveEvent}
          writableCalendars={writableCalendars}
          calendars={calendars}
          user={user}
          onClose={handleClose}
          extraViewSection={renderExtraView && liveEvent ? renderExtraView(liveEvent) : null}
        />
      ) : null}
    </Modal>
  );
}

export default EventModal;
