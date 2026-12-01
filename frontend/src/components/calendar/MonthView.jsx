import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { openCreateModal, openViewModal } from '../../store/slices/uiSlice';
import {
  doesEventOverlapDay,
  getISOWeekNumber,
  getMonthGridDays,
  WEEKDAY_NAMES
} from '../../utils/dateUtils';
import EventItem from './EventItem';

function MonthView({ visibleEvents }) {
  const dispatch = useDispatch();
  const { currentDate } = useSelector((state) => state.ui);
  const dateObj = new Date(currentDate);
  const days = getMonthGridDays(dateObj.getFullYear(), dateObj.getMonth());

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const handleCellClick = (dayDate) => {
    const prefilled = new Date(dayDate);
    prefilled.setHours(9, 0, 0, 0);
    dispatch(openCreateModal(prefilled.toISOString()));
  };

  return (
    <div className="month-grid-wrapper">
      <div className="month-weekdays">
        <div className="month-weekday-cell">W</div>
        {WEEKDAY_NAMES.map((dayName) => (
          <div key={dayName} className="month-weekday-cell">
            {dayName}
          </div>
        ))}
      </div>

      <div className="month-weeks">
        {weeks.map((week) => {
          const weekNum = getISOWeekNumber(week[0].date);
          return (
            <div key={week[0].date.toISOString()} className="month-week-row">
              <div className="month-week-num" title={`Week ${weekNum}`}>
                {weekNum}
              </div>
              {week.map((cell) => {
                const dayEvents = visibleEvents.filter((evt) => doesEventOverlapDay(evt, cell.date));
                return (
                  <div
                    key={cell.date.toISOString()}
                    className={`month-day-cell ${cell.isCurrentMonth ? '' : 'month-day-outside'} ${cell.isToday ? 'month-day-today' : ''}`}
                    onClick={() => handleCellClick(cell.date)}
                  >
                    <div className="month-day-header">
                      <span className="month-day-number">{cell.date.getDate()}</span>
                    </div>
                    <div className="month-day-events">
                      {dayEvents.slice(0, 3).map((evt) => (
                        <EventItem
                          key={evt._id || evt.id}
                          event={evt}
                          onSelect={(selected) => dispatch(openViewModal(selected))}
                        />
                      ))}
                      {dayEvents.length > 3 ? (
                        <span className="badge-subtle">+{dayEvents.length - 3} more</span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MonthView;
