import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import FormInput from '../components/common/FormInput';
import { fetchCalendars } from '../store/slices/calendarSlice';
import { createEvent } from '../store/slices/eventSlice';
import { showToast } from '../store/slices/uiSlice';
import { formatDateTimeLocal } from '../utils/dateUtils';

const COLOR_PRESETS = ['#2563eb', '#10b981', '#8b5cf6', '#ef4444', '#f59e0b', '#ec4899'];

const getInitialTimes = () => {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    start: formatDateTimeLocal(start),
    end: formatDateTimeLocal(end)
  };
};

function CreateEventPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { calendars } = useSelector((state) => state.calendars);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (calendars.length === 0) {
      dispatch(fetchCalendars());
    }
  }, [calendars.length, dispatch]);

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

  const [initialTimes] = useState(getInitialTimes);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('arrangement');
  const [calendarId, setCalendarId] = useState('');
  const [startDate, setStartDate] = useState(initialTimes.start);
  const [endDate, setEndDate] = useState(initialTimes.end);
  const [allDay, setAllDay] = useState(false);
  const [color, setColor] = useState('#2563eb');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState('medium');
  const [status, setStatus] = useState('pending');
  const [remindMinutesBefore, setRemindMinutesBefore] = useState(15);
  const [attendeesText, setAttendeesText] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedCalendarId = calendarId || writableCalendars[0]?._id || '';

  const handleCalendarChange = (nextCalendarId) => {
    setCalendarId(nextCalendarId);
    const target = writableCalendars.find((item) => item._id === nextCalendarId);
    if (!target) {
      return;
    }
    const ownerId = target.owner?._id || target.owner;
    if (String(ownerId) === String(user?.id)) {
      setColor(target.color || '#2563eb');
    } else {
      const share = (target.sharedWith || []).find(
        (entry) => String(entry.user?._id || entry.user) === String(user?.id)
      );
      setColor(share?.color || target.color || '#10b981');
    }
  };

  const handleStartChange = (value) => {
    setStartDate(value);
    const parsed = new Date(value);
    if (type === 'arrangement' && !Number.isNaN(parsed.getTime())) {
      setEndDate(formatDateTimeLocal(new Date(parsed.getTime() + 60 * 60 * 1000)));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Event title is required');
      return;
    }

    const parsedStart = new Date(startDate);
    const parsedEnd = type === 'arrangement' ? new Date(endDate) : parsedStart;
    if (Number.isNaN(parsedStart.getTime())) {
      setFormError('Please provide a valid start date');
      return;
    }
    if (type === 'arrangement' && (Number.isNaN(parsedEnd.getTime()) || parsedEnd < parsedStart)) {
      setFormError('End date must be after start date');
      return;
    }

    const attendees = attendeesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    setSubmitting(true);
    const result = await dispatch(
      createEvent({
        title: title.trim(),
        description: description.trim(),
        calendarId: selectedCalendarId,
        type,
        startDate: parsedStart.toISOString(),
        endDate: parsedEnd.toISOString(),
        allDay,
        color,
        location: location.trim(),
        priority,
        status,
        remindMinutesBefore: Number(remindMinutesBefore) || 0,
        attendees
      })
    );
    setSubmitting(false);

    if (createEvent.fulfilled.match(result)) {
      dispatch(showToast({ type: 'success', message: 'Event created successfully' }));
      navigate('/');
    } else {
      setFormError(result.payload || 'Failed to create event');
    }
  };

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <div
          style={{
            maxWidth: 680,
            margin: '0 auto',
            width: '100%',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: 24,
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/')}
            >
              <ArrowLeft size={16} />
              Back
            </button>
            <h2 style={{ margin: 0 }}>Create Event</h2>
          </div>

          {formError ? (
            <div className="alert alert-error" role="alert">
              {formError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate>
            <FormInput
              id="page-event-title"
              label="Event Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sprint planning, dentist appointment, submit report..."
              required
            />

            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="page-event-type">Category</label>
                <select
                  id="page-event-type"
                  className="form-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="arrangement">Arrangement</option>
                  <option value="reminder">Reminder</option>
                  <option value="task">Task</option>
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="page-event-calendar">Calendar</label>
                <select
                  id="page-event-calendar"
                  className="form-select"
                  value={selectedCalendarId}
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
                id="page-event-start"
                label="Start Date & Time"
                type="datetime-local"
                value={startDate}
                onChange={(e) => handleStartChange(e.target.value)}
                required
              />

              {type === 'arrangement' ? (
                <FormInput
                  id="page-event-end"
                  label="End Date & Time"
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              ) : null}
            </div>

            <div className="form-field">
              <label className="sidebar-checkbox-label">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                />
                <span>All day event</span>
              </label>
            </div>

            {type === 'arrangement' ? (
              <>
                <FormInput
                  id="page-event-location"
                  label="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Office, online link, or address"
                />
                <FormInput
                  id="page-event-attendees"
                  label="Invite Friends by Email (comma-separated)"
                  value={attendeesText}
                  onChange={(e) => setAttendeesText(e.target.value)}
                  placeholder="friend1@example.com, friend2@example.com"
                />
              </>
            ) : null}

            {type === 'task' ? (
              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="page-task-priority">Priority</label>
                  <select
                    id="page-task-priority"
                    className="form-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="page-task-status">Status</label>
                  <select
                    id="page-task-status"
                    className="form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
            ) : null}

            {type === 'reminder' ? (
              <FormInput
                id="page-remind-before"
                label="Remind Minutes Before"
                type="number"
                value={remindMinutesBefore}
                onChange={(e) => setRemindMinutesBefore(e.target.value)}
              />
            ) : null}

            <div className="form-field">
              <label className="form-label">Event Color</label>
              <div className="color-swatches">
                {COLOR_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`color-swatch-btn ${color === hex ? 'selected' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => setColor(hex)}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="page-event-desc">Description</label>
              <textarea
                id="page-event-desc"
                rows={4}
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add agenda, checklist, or details..."
              />
            </div>

            <div className="detail-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate('/')}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default CreateEventPage;
