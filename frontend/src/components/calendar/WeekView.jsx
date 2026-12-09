import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { openCreateModal, openViewModal } from '../../store/slices/uiSlice';
import {
  doesEventOverlapDay,
  formatTime,
  getISOWeekNumber,
  getWeekDays,
  isSameDay,
  layoutDayTimedEvents,
  WEEKDAY_NAMES
} from '../../utils/dateUtils';
import EventItem from './EventItem';

const HOURS = Array.from({ length: 24 }, (_, idx) => idx);
const HOUR_HEIGHT = 48;

function WeekView({ visibleEvents }) {
  const dispatch = useDispatch();
  const { currentDate } = useSelector((state) => state.ui);
  const dateObj = new Date(currentDate);
  const weekDays = getWeekDays(dateObj);
  const weekNumber = getISOWeekNumber(dateObj);
  const [today] = useState(() => new Date());

  const handleSlotClick = (dayDate, hour) => {
    const slotDate = new Date(dayDate);
    slotDate.setHours(hour, 0, 0, 0);
    dispatch(openCreateModal(slotDate.toISOString()));
  };

  return (
    <div className="week-view-wrapper">
      <div className="week-view-header">
        <div className="week-corner-cell">W{weekNumber}</div>
        {weekDays.map((dayDate, index) => (
          <div
            key={dayDate.toISOString()}
            className={`week-day-header-cell ${isSameDay(dayDate, today) ? 'week-day-header-today' : ''}`}
          >
            <div>{WEEKDAY_NAMES[index]}</div>
            <div>{dayDate.getDate()}</div>
          </div>
        ))}
      </div>

      <div className="week-allday-row">
        <div className="week-allday-label">All day</div>
        {weekDays.map((dayDate) => {
          const allDayEvents = visibleEvents.filter(
            (evt) => (evt.allDay || evt.isHoliday) && doesEventOverlapDay(evt, dayDate)
          );
          return (
            <div key={dayDate.toISOString()} className="week-allday-cell">
              {allDayEvents.map((evt) => (
                <EventItem
                  key={evt._id || evt.id}
                  event={evt}
                  onSelect={(selected) => dispatch(openViewModal(selected))}
                />
              ))}
            </div>
          );
        })}
      </div>

      <div className="week-grid-body">
        <div className="week-hours-column">
          {HOURS.map((hour) => (
            <div key={hour} className="week-hour-label">
              {String(hour).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {weekDays.map((dayDate) => {
          const timedEvents = visibleEvents.filter(
            (evt) => !evt.allDay && !evt.isHoliday && doesEventOverlapDay(evt, dayDate)
          );
          const layoutItems = layoutDayTimedEvents(timedEvents, dayDate);

          return (
            <div key={dayDate.toISOString()} className="week-day-column">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="week-hour-slot"
                  onClick={() => handleSlotClick(dayDate, hour)}
                />
              ))}

              {layoutItems.map(({ event: evt, startMin, endMin, col, totalCols }) => {
                const topPx = (startMin / 60) * HOUR_HEIGHT;
                const heightPx = Math.max(((endMin - startMin) / 60) * HOUR_HEIGHT, 38);
                const isCompact = heightPx < 38;
                const leftExpr = `calc(${(col / totalCols) * 100}% + 2px)`;
                const widthExpr = `calc(${(1 / totalCols) * 100}% - 4px)`;

                return (
                  <button
                    key={evt._id}
                    type="button"
                    className={`week-timed-event ${isCompact ? 'week-timed-event-compact' : ''} ${evt.type === 'task' && evt.status === 'completed' ? 'event-chip-completed' : ''}`}
                    style={{
                      top: `${topPx}px`,
                      height: `${Math.min(heightPx, 24 * HOUR_HEIGHT - topPx)}px`,
                      left: leftExpr,
                      width: widthExpr,
                      backgroundColor: evt.color || '#2563eb'
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch(openViewModal(evt));
                    }}
                    title={`${evt.title} (${formatTime(evt.startDate)} - ${formatTime(evt.endDate)})`}
                  >
                    <strong className="event-chip-title">{evt.title}</strong>
                    {!isCompact && (
                      <span className="event-chip-title">
                        {formatTime(evt.startDate)} - {formatTime(evt.endDate)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WeekView;
