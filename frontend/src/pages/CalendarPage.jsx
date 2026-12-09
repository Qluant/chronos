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
import { fetchEvents, fetchInvitations } from '../store/slices/eventSlice';
import { openCreateModal } from '../store/slices/uiSlice';

function CalendarPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { calendars, holidays, showHolidays } = useSelector((state) => state.calendars);
  const { events } = useSelector((state) => state.events);
  const { viewMode, currentDate, searchQuery, categoryFilters, eventModal } = useSelector((state) => state.ui);

  const activeYear = new Date(currentDate).getFullYear();

  useEffect(() => {
    dispatch(fetchCalendars());
    dispatch(fetchInvitations());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchEvents(searchQuery ? { search: searchQuery } : {}));
  }, [dispatch, searchQuery]);

  useEffect(() => {
    if (user?.region) {
      dispatch(fetchHolidays({ year: activeYear, countryCode: user.region }));
    }
  }, [dispatch, activeYear, user?.region]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (eventModal.isOpen) {
        return;
      }
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) {
        return;
      }
      if (event.shiftKey && (event.key === 'N' || event.key === 'n')) {
        event.preventDefault();
        const defaultDate = new Date(currentDate);
        defaultDate.setHours(9, 0, 0, 0);
        dispatch(openCreateModal({ date: defaultDate.toISOString(), defaultType: 'task' }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatch, currentDate, eventModal.isOpen]);

  const visibleEvents = useMemo(() => {
    const visibleCalendarIds = new Set(
      calendars
        .filter((cal) => cal.isDefault || cal.isVisible)
        .map((cal) => String(cal._id))
    );
    const allAccessibleCalendarIds = new Set(calendars.map((cal) => String(cal._id)));
    const userEmail = String(user?.email || '').trim().toLowerCase();

    const filteredUserEvents = events.filter((evt) => {
      const calId = String(evt.calendarId?._id || evt.calendarId);
      const isFromOwnOrSharedCal = allAccessibleCalendarIds.has(calId);
      const isInvitedGuest = Boolean(
        userEmail && (evt.attendees || []).some(
          (item) => item.email === userEmail && item.status !== 'declined'
        )
      );
      const isCalendarVisible = isFromOwnOrSharedCal
        ? visibleCalendarIds.has(calId)
        : isInvitedGuest;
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
  }, [calendars, events, holidays, showHolidays, categoryFilters, searchQuery, user?.email]);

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
