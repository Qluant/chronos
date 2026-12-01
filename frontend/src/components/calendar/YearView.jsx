import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { openCreateModal, setCurrentDate, setViewMode } from '../../store/slices/uiSlice';
import {
  doesEventOverlapDay,
  getMonthGridDays,
  MONTH_NAMES,
  WEEKDAY_NAMES
} from '../../utils/dateUtils';

function YearView({ visibleEvents }) {
  const dispatch = useDispatch();
  const { currentDate } = useSelector((state) => state.ui);
  const year = new Date(currentDate).getFullYear();

  const handleMonthSelect = (monthIndex) => {
    const next = new Date(year, monthIndex, 1);
    dispatch(setCurrentDate(next.toISOString()));
    dispatch(setViewMode('month'));
  };

  const handleDayClick = (dayDate) => {
    const prefilled = new Date(dayDate);
    prefilled.setHours(9, 0, 0, 0);
    dispatch(openCreateModal(prefilled.toISOString()));
  };

  return (
    <div className="year-grid">
      {MONTH_NAMES.map((monthName, monthIndex) => {
        const days = getMonthGridDays(year, monthIndex);
        return (
          <section key={monthName} className="year-month-card">
            <button
              type="button"
              className="year-month-title"
              onClick={() => handleMonthSelect(monthIndex)}
            >
              {monthName}
            </button>
            <div className="year-mini-weekdays">
              {WEEKDAY_NAMES.map((name) => (
                <div key={name} className="year-mini-weekday">
                  {name.charAt(0)}
                </div>
              ))}
            </div>
            <div className="year-mini-days">
              {days.map((cell) => {
                const hasEvent = cell.isCurrentMonth
                  && visibleEvents.some((evt) => doesEventOverlapDay(evt, cell.date));
                return (
                  <button
                    key={cell.date.toISOString()}
                    type="button"
                    className={`year-mini-day ${cell.isCurrentMonth ? '' : 'year-mini-day-outside'} ${cell.isToday ? 'year-mini-day-today' : ''}`}
                    onClick={() => handleDayClick(cell.date)}
                  >
                    <span>{cell.date.getDate()}</span>
                    {hasEvent ? <span className="year-mini-dot" /> : null}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default YearView;
