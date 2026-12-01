import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Edit2, Lock, Plus, Trash2 } from 'lucide-react';
import Modal from '../common/Modal';
import FormInput from '../common/FormInput';
import {
  createCalendar,
  deleteCalendar,
  toggleCalendarLocalVisibility,
  toggleHolidaysVisibility,
  updateCalendar
} from '../../store/slices/calendarSlice';
import { showToast } from '../../store/slices/uiSlice';

const CALENDAR_COLORS = ['#2563eb', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

function CalendarList() {
  const dispatch = useDispatch();
  const { calendars, showHolidays } = useSelector((state) => state.calendars);
  const { user } = useSelector((state) => state.auth);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCalendar, setEditingCalendar] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#10b981');
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setEditingCalendar(null);
    setName('');
    setDescription('');
    setColor('#10b981');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (calendar) => {
    setEditingCalendar(calendar);
    setName(calendar.name);
    setDescription(calendar.description || '');
    setColor(calendar.color || '#2563eb');
    setFormError('');
    setModalOpen(true);
  };

  const handleToggle = (calendar) => {
    if (calendar.isDefault) {
      return;
    }
    dispatch(toggleCalendarLocalVisibility(calendar._id));
    if (String(calendar.owner?._id || calendar.owner) === String(user?.id)) {
      dispatch(updateCalendar({ id: calendar._id, updates: { isVisible: !calendar.isVisible } }));
    }
  };

  const handleSaveCalendar = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Calendar name is required');
      return;
    }

    if (editingCalendar) {
      const res = await dispatch(
        updateCalendar({
          id: editingCalendar._id,
          updates: { name: name.trim(), description: description.trim(), color }
        })
      );
      if (updateCalendar.fulfilled.match(res)) {
        dispatch(showToast({ type: 'success', message: 'Calendar updated' }));
        setModalOpen(false);
      } else {
        setFormError(res.payload || 'Failed to update calendar');
      }
    } else {
      const res = await dispatch(
        createCalendar({ name: name.trim(), description: description.trim(), color })
      );
      if (createCalendar.fulfilled.match(res)) {
        dispatch(showToast({ type: 'success', message: 'Calendar created' }));
        setModalOpen(false);
      } else {
        setFormError(res.payload || 'Failed to create calendar');
      }
    }
  };

  const handleDeleteCalendar = async (calendarId) => {
    const res = await dispatch(deleteCalendar(calendarId));
    if (deleteCalendar.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: 'Calendar deleted' }));
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Cannot delete calendar' }));
    }
  };

  return (
    <section>
      <div className="sidebar-section-header">
        <h2 className="sidebar-section-title">My Calendars</h2>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={openCreate}
          title="Add new calendar"
          aria-label="Add new calendar"
        >
          <Plus size={15} />
        </button>
      </div>

      <div className="sidebar-list">
        {calendars.map((calendar) => {
          const isOwner = String(calendar.owner?._id || calendar.owner) === String(user?.id);
          return (
            <div key={calendar._id} className="sidebar-item">
              <label className="sidebar-checkbox-label">
                <input
                  type="checkbox"
                  checked={calendar.isDefault ? true : calendar.isVisible}
                  disabled={calendar.isDefault}
                  onChange={() => handleToggle(calendar)}
                />
                <span
                  className="color-dot"
                  style={{ backgroundColor: calendar.color || '#2563eb' }}
                />
                <span className="sidebar-item-name" title={calendar.description || calendar.name}>
                  {calendar.name}
                </span>
              </label>

              <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                {isOwner ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => openEdit(calendar)}
                    aria-label={`Edit ${calendar.name}`}
                    style={{ padding: 4 }}
                  >
                    <Edit2 size={12} />
                  </button>
                ) : null}

                {calendar.isDefault ? (
                  <span className="badge-subtle" title="Main calendar cannot be hidden or deleted">
                    <Lock size={11} />
                  </span>
                ) : isOwner ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteCalendar(calendar._id)}
                    aria-label={`Delete ${calendar.name}`}
                    style={{ padding: 4 }}
                  >
                    <Trash2 size={12} />
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}

        <div className="sidebar-item">
          <label className="sidebar-checkbox-label">
            <input
              type="checkbox"
              checked={showHolidays}
              onChange={() => dispatch(toggleHolidaysVisibility())}
            />
            <span className="color-dot" style={{ backgroundColor: '#f59e0b' }} />
            <span className="sidebar-item-name">
              National Holidays ({user?.region || 'UA'})
            </span>
          </label>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        title={editingCalendar ? 'Edit Calendar' : 'Create Calendar'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSaveCalendar} noValidate>
          {formError ? (
            <div className="alert alert-error" role="alert">
              {formError}
            </div>
          ) : null}
          <FormInput
            id="calendar-name"
            label="Calendar Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Work, Study, Fitness..."
            required
          />
          <FormInput
            id="calendar-description"
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
          />
          <div className="form-field">
            <label className="form-label">Color</label>
            <div className="color-swatches">
              {CALENDAR_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`color-swatch-btn ${color === hex ? 'selected' : ''}`}
                  style={{ backgroundColor: hex }}
                  onClick={() => setColor(hex)}
                  aria-label={`Select calendar color ${hex}`}
                />
              ))}
            </div>
          </div>
          <div className="detail-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingCalendar ? 'Save Calendar' : 'Create Calendar'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

export default CalendarList;
