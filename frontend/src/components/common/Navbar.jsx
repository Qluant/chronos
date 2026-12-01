import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Menu, Plus, Search, User } from 'lucide-react';
import { logout, updateProfile } from '../../store/slices/authSlice';
import { fetchCountries } from '../../store/slices/calendarSlice';
import { setSearchQuery, showToast, toggleSidebar } from '../../store/slices/uiSlice';
import Modal from './Modal';
import FormInput from './FormInput';
import NotificationBell from './NotificationBell';

const DEFAULT_COUNTRIES = [
  { countryCode: 'UA', name: 'Ukraine' },
  { countryCode: 'US', name: 'United States' },
  { countryCode: 'GB', name: 'United Kingdom' },
  { countryCode: 'DE', name: 'Germany' },
  { countryCode: 'PL', name: 'Poland' },
  { countryCode: 'FR', name: 'France' },
  { countryCode: 'CA', name: 'Canada' }
];

function ProfileModalBody({ user, countries, onClose }) {
  const dispatch = useDispatch();
  const [name, setName] = useState(user?.name || '');
  const [region, setRegion] = useState(user?.region || 'UA');
  const [saving, setSaving] = useState(false);

  const countryOptions = countries.length > 0 ? countries : DEFAULT_COUNTRIES;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      return;
    }
    setSaving(true);
    const res = await dispatch(updateProfile({ name: name.trim(), region }));
    setSaving(false);
    if (updateProfile.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: 'Profile and holiday region updated' }));
      onClose();
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Failed to update profile' }));
    }
  };

  return (
    <form onSubmit={handleSave}>
      <FormInput
        id="profile-name"
        label="Display Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <div className="form-field">
        <label className="form-label" htmlFor="profile-region">
          Holiday Region
        </label>
        <select
          id="profile-region"
          className="form-select"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
        >
          {countryOptions.map((item) => (
            <option key={item.countryCode} value={item.countryCode}>
              {item.name} ({item.countryCode})
            </option>
          ))}
        </select>
      </div>
      <div className="detail-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}

function Navbar({ extraActions = null }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { countries } = useSelector((state) => state.calendars);
  const { searchQuery } = useSelector((state) => state.ui);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(setSearchQuery(localSearch));
    }, 250);
    return () => clearTimeout(timer);
  }, [localSearch, dispatch]);

  const handleOpenProfile = () => {
    if (countries.length === 0) {
      dispatch(fetchCountries());
    }
    setProfileOpen(true);
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <>
      <header className="navbar">
        <div className="navbar-left">
          <button
            type="button"
            className="btn btn-ghost btn-sm navbar-menu-btn"
            onClick={() => dispatch(toggleSidebar())}
            aria-label="Toggle sidebar"
          >
            <Menu size={20} />
          </button>
          <Link to="/" className="navbar-brand">
            <span className="navbar-brand-icon">
              <CalendarDays size={18} />
            </span>
            <span className="navbar-brand-text">Chronos</span>
          </Link>
        </div>

        <div className="navbar-search">
          <Search size={16} className="navbar-search-icon" />
          <input
            type="search"
            className="navbar-search-input"
            placeholder="Search events, tasks, reminders..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            aria-label="Search events"
          />
        </div>

        <div className="navbar-actions">
          <NotificationBell />
          {extraActions}

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/events/new')}
          >
            <Plus size={16} />
            <span className="navbar-create-label">Create Event</span>
          </button>

          {user ? (
            <button
              type="button"
              className="navbar-user"
              onClick={handleOpenProfile}
              style={{ border: 'none', cursor: 'pointer' }}
              title="Profile & Region Settings"
            >
              <User size={15} />
              <span className="navbar-user-name">{user.name}</span>
            </button>
          ) : null}

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>

      <Modal
        isOpen={profileOpen}
        title="Profile & Region Settings"
        onClose={() => setProfileOpen(false)}
      >
        {profileOpen && user ? (
          <ProfileModalBody
            key={`${user.id}-${user.region}`}
            user={user}
            countries={countries}
            onClose={() => setProfileOpen(false)}
          />
        ) : null}
      </Modal>
    </>
  );
}

export default Navbar;
