import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { setCurrentDate, setViewMode } from '../../store/slices/uiSlice';
import { getISOWeekNumber, getWeekDays, MONTH_NAMES, SHORT_MONTH_NAMES } from '../../utils/dateUtils';

function CalendarHeader() {
  const dispatch = useDispatch();
  const { viewMode, currentDate } = useSelector((state) => state.ui);
  const dateObj = new Date(currentDate);
  const weekNumber = getISOWeekNumber(dateObj);

  const navigateStep = (direction) => {
    const next = new Date(dateObj);
    if (viewMode === 'week') {
      next.setDate(next.getDate() + direction * 7);
    } else if (viewMode === 'month') {
      next.setMonth(next.getMonth() + direction);
    } else {
      next.setFullYear(next.getFullYear() + direction);
    }
    dispatch(setCurrentDate(next.toISOString()));
  };

  const getHeaderTitle = () => {
    if (viewMode === 'year') {
      return `${dateObj.getFullYear()}`;
    }
    if (viewMode === 'week') {
      const days = getWeekDays(dateObj);
      const first = days[0];
      const last = days[6];
      if (first.getMonth() === last.getMonth()) {
        return `${MONTH_NAMES[first.getMonth()]} ${first.getDate()} - ${last.getDate()}, ${last.getFullYear()}`;
      }
      return `${SHORT_MONTH_NAMES[first.getMonth()]} ${first.getDate()} - ${SHORT_MONTH_NAMES[last.getMonth()]} ${last.getDate()}, ${last.getFullYear()}`;
    }
    return `${MONTH_NAMES[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
  };

  return (
    <div className="calendar-header">
      <div className="calendar-nav-group">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => dispatch(setCurrentDate(new Date().toISOString()))}
        >
          Today
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => navigateStep(-1)}
          aria-label="Previous period"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => navigateStep(1)}
          aria-label="Next period"
        >
          <ChevronRight size={16} />
        </button>
        <h2 className="calendar-title">{getHeaderTitle()}</h2>
        {viewMode === 'week' ? (
          <span className="week-number-pill">Week {weekNumber}</span>
        ) : null}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="badge-subtle" title="Quick create task shortcut">
          Shift+N: Quick Task
        </span>
        <div className="view-switcher" role="tablist" aria-label="Calendar views">
          {['week', 'month', 'year'].map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={viewMode === mode}
              className={`view-switcher-btn ${viewMode === mode ? 'active' : ''}`}
              onClick={() => dispatch(setViewMode(mode))}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CalendarHeader;
