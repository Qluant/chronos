import React, { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import CalendarHeader from '../components/calendar/CalendarHeader';
import MonthView from '../components/calendar/MonthView';
import WeekView from '../components/calendar/WeekView';
import YearView from '../components/calendar/YearView';
import EventModal from '../components/calendar/EventModal';
import EventNotesFeed from '../components/calendar/EventNotesFeed';
import { fetchCalendars, fetchHolidays } from '../store/slices/calendarSlice';
import { fetchEvents } from '../store/slices/eventSlice';

function CalendarPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { calendars, holidays, showHolidays } = useSelector((state) => state.calendars);
  const { events } = useSelector((state) => state.events);
  const { viewMode, currentDate, searchQuery, categoryFilters } = useSelector((state) => state.ui);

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

  const visibleEvents = useMemo(() => {
    const visibleCalendarIds = new Set(
      calendars
        .filter((cal) => cal.isDefault || cal.isVisible)
        .map((cal) => String(cal._id))
    );

    const filteredUserEvents = events.filter((evt) => {
      const calId = String(evt.calendarId?._id || evt.calendarId);
      const isCalendarVisible = visibleCalendarIds.size === 0 || visibleCalendarIds.has(calId);
      const isCategoryVisible = categoryFilters[evt.type] !== false;
      return isCalendarVisible && isCategoryVisible;
    });

    const filteredHolidays = (showHolidays && categoryFilters.holiday)
      ? holidays.filter((holiday) => {
          if (!searchQuery.trim()) {
            return true;
          }
          return holiday.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
        })
      : [];

    return [...filteredUserEvents, ...filteredHolidays];
  }, [calendars, events, holidays, showHolidays, categoryFilters, searchQuery]);

  return (
    <div className="app-shell">
      <Navbar />
      <div className="workspace-body">
        <Sidebar />
        <main className="main-content">
          <CalendarHeader />
          {viewMode === 'week' ? <WeekView visibleEvents={visibleEvents} /> : null}
          {viewMode === 'month' ? <MonthView visibleEvents={visibleEvents} /> : null}
          {viewMode === 'year' ? <YearView visibleEvents={visibleEvents} /> : null}
        </main>
      </div>
      <EventModal renderExtraView={(evt) => <EventNotesFeed event={evt} />} />
    </div>
  );
}

export default CalendarPage;
