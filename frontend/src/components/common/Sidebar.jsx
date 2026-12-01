import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setSidebarOpen, toggleCategoryFilter } from '../../store/slices/uiSlice';
import CalendarList from '../calendar/CalendarList';

const CATEGORY_ITEMS = [
  { key: 'arrangement', label: 'Arrangements', color: '#2563eb' },
  { key: 'reminder', label: 'Reminders', color: '#8b5cf6' },
  { key: 'task', label: 'Tasks', color: '#10b981' },
  { key: 'holiday', label: 'Holidays', color: '#f59e0b' }
];

function Sidebar({ children }) {
  const dispatch = useDispatch();
  const { categoryFilters, sidebarOpen } = useSelector((state) => state.ui);

  return (
    <>
      {sidebarOpen ? (
        <div
          className="sidebar-backdrop"
          onClick={() => dispatch(setSidebarOpen(false))}
        />
      ) : null}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <CalendarList />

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
