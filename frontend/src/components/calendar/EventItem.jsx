import React from 'react';
import { Bell, Calendar, CheckSquare, Sparkles } from 'lucide-react';
import { formatTime } from '../../utils/dateUtils';

const getCategoryIcon = (type) => {
  if (type === 'reminder') {
    return <Bell size={11} />;
  }
  if (type === 'task') {
    return <CheckSquare size={11} />;
  }
  if (type === 'holiday') {
    return <Sparkles size={11} />;
  }
  return <Calendar size={11} />;
};

function EventItem({ event, onSelect }) {
  const isCompleted = event.type === 'task' && event.status === 'completed';

  return (
    <button
      type="button"
      className={`event-chip ${isCompleted ? 'event-chip-completed' : ''}`}
      style={{ backgroundColor: event.color || '#2563eb' }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(event);
      }}
      title={event.title}
    >
      {getCategoryIcon(event.type)}
      {!event.allDay && !event.isHoliday ? (
        <span className="event-chip-time">{formatTime(event.startDate)}</span>
      ) : null}
      <span className="event-chip-title">{event.title}</span>
    </button>
  );
}

export default EventItem;
