import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Lock } from 'lucide-react';
import {
  toggleCalendarLocalVisibility,
  toggleHolidaysVisibility,
  updateCalendar
} from '../../store/slices/calendarSlice';
import { setSidebarOpen, toggleCategoryFilter } from '../../store/slices/uiSlice';

const CATEGORY_ITEMS = [
  { key: 'arrangement', label: 'Arrangements', color: '#2563eb' },
  { key: 'reminder', label: 'Reminders', color: '#8b5cf6' },
  { key: 'task', label: 'Tasks', color: '#10b981' },
  { key: 'holiday', label: 'Holidays', color: '#f59e0b' }
];

function Sidebar({ children }) {
  const dispatch = useDispatch();
  const { calendars, showHolidays } = useSelector((state) => state.calendars);
  const { user } = useSelector((state) => state.auth);
  const { categoryFilters, sidebarOpen } = useSelector((state) => state.ui);

  const handleToggleCalendar = (calendar) => {
    if (calendar.isDefault) {
      return;
    }
    dispatch(toggleCalendarLocalVisibility(calendar._id));
    if (String(calendar.owner?._id || calendar.owner) === String(user?.id)) {
      dispatch(updateCalendar({ id: calendar._id, updates: { isVisible: !calendar.isVisible } }));
    }
  };

  return (
    <>
      {sidebarOpen ? (
        <div
          className="sidebar-backdrop"
          onClick={() => dispatch(setSidebarOpen(false))}
        />
      ) : null}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <section>
          <div className="sidebar-section-header">
            <h2 className="sidebar-section-title">My Calendars</h2>
          </div>
          <div className="sidebar-list">
            {calendars.map((calendar) => (
              <div key={calendar._id} className="sidebar-item">
                <label className="sidebar-checkbox-label">
                  <input
                    type="checkbox"
                    checked={calendar.isDefault ? true : calendar.isVisible}
                    disabled={calendar.isDefault}
                    onChange={() => handleToggleCalendar(calendar)}
                  />
                  <span
                    className="color-dot"
                    style={{ backgroundColor: calendar.color || '#2563eb' }}
                  />
                  <span className="sidebar-item-name">{calendar.name}</span>
                </label>
                {calendar.isDefault ? (
                  <span className="badge-subtle" title="Main calendar cannot be hidden or deleted">
                    <Lock size={11} />
                  </span>
                ) : null}
              </div>
            ))}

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
        </section>

        <section>
          <div className="sidebar-section-header">
            <h2 className="sidebar-section-title">Categories</h2>
          </div>
          <div className="sidebar-list">
            {CATEGORY_ITEMS.map((item) => (
              <div key={item.key} className="sidebar-item">
                <label className="sidebar-checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(categoryFilters[item.key])}
                    onChange={() => dispatch(toggleCategoryFilter(item.key))}
                  />
                  <span className="color-dot" style={{ backgroundColor: item.color }} />
                  <span className="sidebar-item-name">{item.label}</span>
                </label>
              </div>
            ))}
          </div>
        </section>

        {children}
      </aside>
    </>
  );
}

export default Sidebar;
