import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Edit2, Lock, LogOut, Palette, Plus, Share2, Trash2, UserMinus } from 'lucide-react';
import Modal from '../common/Modal';
import FormInput from '../common/FormInput';
import {
  createCalendar,
  deleteCalendar,
  removeCollaborator,
  shareCalendar,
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

  const [shareModalCalId, setShareModalCalId] = useState(null);
  const [shareEmail, setShareEmail] = useState('');
  const [shareRole, setShareRole] = useState('editor');
  const [shareColor, setShareColor] = useState('#10b981');
  const [shareError, setShareError] = useState('');

  const [colorModalCal, setColorModalCal] = useState(null);
  const [mySharedColor, setMySharedColor] = useState('#10b981');

  const activeShareCalendar = calendars.find((c) => c._id === shareModalCalId) || null;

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

  const openShare = (calendar) => {
    setShareModalCalId(calendar._id);
    setShareEmail('');
    setShareRole('editor');
    setShareColor('#10b981');
    setShareError('');
  };

  const openCollaboratorColor = (calendar) => {
    const myEntry = (calendar.sharedWith || []).find(
      (entry) => String(entry.user?._id || entry.user) === String(user?.id)
    );
    setColorModalCal(calendar);
    setMySharedColor(myEntry?.color || '#10b981');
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

  const handleShareSubmit = async (e) => {
    e.preventDefault();
    setShareError('');
    if (!shareEmail.trim() || !shareEmail.includes('@')) {
      setShareError('Please enter a valid user email');
      return;
    }
    const res = await dispatch(
      shareCalendar({
        id: activeShareCalendar._id,
        email: shareEmail.trim(),
        role: shareRole,
        color: shareColor
      })
    );
    if (shareCalendar.fulfilled.match(res)) {
      setShareEmail('');
      dispatch(showToast({ type: 'success', message: 'Calendar shared successfully' }));
    } else {
      setShareError(res.payload || 'Failed to share calendar');
    }
  };

  const handleRemoveCollaborator = async (calendarId, userId) => {
    const res = await dispatch(removeCollaborator({ id: calendarId, userId }));
    if (removeCollaborator.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: 'Collaborator updated' }));
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Failed to remove collaborator' }));
    }
  };

  const handleSaveMyColor = async (e) => {
    e.preventDefault();
    if (!colorModalCal) {
      return;
    }
    const res = await dispatch(
      updateCalendar({
        id: colorModalCal._id,
        updates: { myColor: mySharedColor }
      })
    );
    if (updateCalendar.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: 'Your event color updated' }));
      setColorModalCal(null);
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Failed to update color' }));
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
                <span
                  className="sidebar-item-name"
                  title={
                    isOwner
                      ? calendar.description || calendar.name
                      : `Shared by ${calendar.owner?.name || 'owner'}`
                  }
                >
                  {calendar.name}
                </span>
              </label>

              <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                {!isOwner ? (
                  <>
                    <span className="badge-subtle">Shared</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openCollaboratorColor(calendar)}
                      title="Choose my event color"
                      aria-label={`Choose color for ${calendar.name}`}
                      style={{ padding: 4 }}
                    >
                      <Palette size={12} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemoveCollaborator(calendar._id, user?.id)}
                      title="Leave shared calendar"
                      aria-label={`Leave ${calendar.name}`}
                      style={{ padding: 4 }}
                    >
                      <LogOut size={12} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openShare(calendar)}
                      title="Share calendar"
                      aria-label={`Share ${calendar.name}`}
                      style={{ padding: 4 }}
                    >
                      <Share2 size={12} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openEdit(calendar)}
                      aria-label={`Edit ${calendar.name}`}
                      style={{ padding: 4 }}
                    >
                      <Edit2 size={12} />
                    </button>
                    {calendar.isDefault ? (
                      <span className="badge-subtle" title="Main calendar cannot be hidden or deleted">
                        <Lock size={11} />
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDeleteCalendar(calendar._id)}
                        aria-label={`Delete ${calendar.name}`}
                        style={{ padding: 4 }}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </>
                )}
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

      <Modal
        isOpen={Boolean(activeShareCalendar)}
        title={activeShareCalendar ? `Share "${activeShareCalendar.name}"` : 'Share Calendar'}
        onClose={() => setShareModalCalId(null)}
      >
        {activeShareCalendar ? (
          <div>
            <form onSubmit={handleShareSubmit} noValidate>
              {shareError ? (
                <div className="alert alert-error" role="alert">
                  {shareError}
                </div>
              ) : null}

              <FormInput
                id="share-user-email"
                label="Collaborator Email"
                type="email"
                value={shareEmail}
                onChange={(e) => setShareEmail(e.target.value)}
                placeholder="teammate@example.com"
                required
              />

              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="share-role">Permission Role</label>
                  <select
                    id="share-role"
                    className="form-select"
                    value={shareRole}
                    onChange={(e) => setShareRole(e.target.value)}
                  >
                    <option value="editor">Editor (Create &amp; edit events)</option>
                    <option value="viewer">Viewer (Read-only)</option>
                  </select>
                </div>

                <div className="form-field">
                  <label className="form-label">Collaborator Event Color</label>
                  <div className="color-swatches" style={{ paddingTop: 6 }}>
                    {CALENDAR_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`color-swatch-btn ${shareColor === hex ? 'selected' : ''}`}
                        style={{ backgroundColor: hex }}
                        onClick={() => setShareColor(hex)}
                        aria-label={`Select collaborator color ${hex}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  Invite Collaborator
                </button>
              </div>
            </form>

            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--text-secondary)' }}>
                Current Collaborators
              </h4>
              {activeShareCalendar.sharedWith && activeShareCalendar.sharedWith.length > 0 ? (
                <div className="sidebar-list">
                  {activeShareCalendar.sharedWith.map((entry) => {
                    const collabUser = entry.user;
                    const collabId = collabUser?._id || collabUser;
                    return (
                      <div key={collabId} className="sidebar-item" style={{ border: '1px solid var(--border-color)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="color-dot" style={{ backgroundColor: entry.color }} />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>
                              {collabUser?.name || collabUser?.email || 'Collaborator'}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {collabUser?.email} · {entry.role}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleRemoveCollaborator(activeShareCalendar._id, collabId)}
                          title="Remove collaborator"
                          aria-label="Remove collaborator"
                        >
                          <UserMinus size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                  No collaborators yet. Invite a registered user by email above.
                </p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={Boolean(colorModalCal)}
        title="My Event Color"
        onClose={() => setColorModalCal(null)}
      >
        <form onSubmit={handleSaveMyColor}>
          <p style={{ marginTop: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Choose the default color for events you create in &ldquo;{colorModalCal?.name}&rdquo;.
          </p>
          <div className="color-swatches" style={{ marginBottom: 16 }}>
            {CALENDAR_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`color-swatch-btn ${mySharedColor === hex ? 'selected' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => setMySharedColor(hex)}
                aria-label={`Select color ${hex}`}
              />
            ))}
          </div>
          <div className="detail-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setColorModalCal(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Color
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

export default CalendarList;
