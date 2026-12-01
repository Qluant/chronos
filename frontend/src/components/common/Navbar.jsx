import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Menu, Plus, Search, User } from 'lucide-react';
import { logout } from '../../store/slices/authSlice';
import { setSearchQuery, toggleSidebar } from '../../store/slices/uiSlice';

function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { searchQuery } = useSelector((state) => state.ui);
  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(setSearchQuery(localSearch));
    }, 250);
    return () => clearTimeout(timer);
  }, [localSearch, dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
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
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate('/events/new')}
        >
          <Plus size={16} />
          <span className="navbar-create-label">Create Event</span>
        </button>

        {user ? (
          <div className="navbar-user">
            <User size={15} />
            <span className="navbar-user-name">{user.name}</span>
          </div>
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
  );
}

export default Navbar;
