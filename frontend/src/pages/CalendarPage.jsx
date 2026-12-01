import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import { fetchCalendars, fetchHolidays } from '../store/slices/calendarSlice';
import { fetchEvents } from '../store/slices/eventSlice';
import { setViewMode } from '../store/slices/uiSlice';

function CalendarPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { calendars } = useSelector((state) => state.calendars);
  const { events } = useSelector((state) => state.events);
  const { viewMode, currentDate, searchQuery } = useSelector((state) => state.ui);

  const activeYear = new Date(currentDate).getFullYear();

  useEffect(() => {
    dispatch(fetchCalendars());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchEvents(searchQuery ? { search: searchQuery } : {}));
  }, [dispatch, searchQuery]);

  useEffect(() => {
    if (user?.region) {
      dispatch(fetchHolidays({ year: activeYear, countryCode: user.region }));
    }
  }, [dispatch, activeYear, user?.region]);

  return (
    <div className="app-shell">
      <Navbar />
      <div className="workspace-body">
        <Sidebar />
        <main className="main-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0 }}>Calendar Workspace</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              {['week', 'month', 'year'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`btn btn-sm ${viewMode === mode ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => dispatch(setViewMode(mode))}
                >
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <p>
            Active view: <strong>{viewMode}</strong> | Calendars loaded: <strong>{calendars.length}</strong> | Events loaded: <strong>{events.length}</strong>
          </p>
        </main>
      </div>
    </div>
  );
}

export default CalendarPage;
