export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const SHORT_MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const isSameDay = (dateA, dateB) => {
  const a = new Date(dateA);
  const b = new Date(dateB);
  return (
    a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate()
  );
};

export const getStartOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const getEndOfDay = (date) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

export const getDaysBetween = (date1, date2) => {
  const start = getStartOfDay(date1);
  const end = getStartOfDay(date2);
  const diffMs = end.getTime() - start.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
};

export const getISOWeekNumber = (date) => {
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  target.setDate(target.getDate() + 3 - ((target.getDay() + 6) % 7));
  const week1 = new Date(target.getFullYear(), 0, 4);
  return (
    1 + Math.round(
      ((target.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7
    )
  );
};

export const getMondayOfWeek = (date) => {
  const d = getStartOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
};

export const getWeekDays = (date) => {
  const monday = getMondayOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => {
    const dayDate = new Date(monday);
    dayDate.setDate(monday.getDate() + index);
    return dayDate;
  });
};

export const getMonthGridDays = (year, month) => {
  const firstOfMonth = new Date(year, month, 1);
  const startGrid = getMondayOfWeek(firstOfMonth);
  const today = new Date();

  return Array.from({ length: 42 }, (_, index) => {
    const cellDate = new Date(startGrid);
    cellDate.setDate(startGrid.getDate() + index);
    return {
      date: cellDate,
      isCurrentMonth: cellDate.getMonth() === month,
      isToday: isSameDay(cellDate, today)
    };
  });
};

export const doesEventOverlapDay = (event, dayDate) => {
  const dayStart = getStartOfDay(dayDate);
  const dayEnd = getEndOfDay(dayDate);
  const eventStart = new Date(event.startDate);
  const eventEnd = new Date(event.endDate || event.startDate);

  if (event.isHoliday && event.date) {
    const [y, m, d] = event.date.split('-').map(Number);
    const holidayDate = new Date(y, m - 1, d);
    return isSameDay(holidayDate, dayDate);
  }

  return eventStart <= dayEnd && eventEnd >= dayStart;
};

export const formatTime = (date) => {
  const d = new Date(date);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
};

export const formatDateTimeLocal = (date) => {
  const d = new Date(date);
  const pad = (val) => String(val).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const getEventDurationMinutes = (event) => {
  const start = new Date(event.startDate);
  const end = new Date(event.endDate || event.startDate);
  const diff = Math.round((end.getTime() - start.getTime()) / 60000);
  return Math.max(diff, 30);
};

export const layoutDayTimedEvents = (events, dayDate) => {
  const dayStartMs = getStartOfDay(dayDate).getTime();
  const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

  const items = (events || [])
    .map((event) => {
      const rawStartMs = new Date(event.startDate).getTime();
      const rawEndMs = new Date(event.endDate || event.startDate).getTime();
      const clampedStartMs = Math.max(rawStartMs, dayStartMs);
      const minVisualEndMs = Math.max(rawEndMs, rawStartMs + 30 * 60000);
      const clampedEndMs = Math.min(minVisualEndMs, dayEndMs);

      let startMin = Math.round((clampedStartMs - dayStartMs) / 60000);
      let endMin = Math.round((clampedEndMs - dayStartMs) / 60000);

      if (startMin > 1410) {
        startMin = 1410;
      }
      if (endMin - startMin < 30) {
        endMin = Math.min(startMin + 30, 1440);
      }

      return {
        event,
        startMin,
        endMin
      };
    })
    .sort((a, b) => a.startMin - b.startMin || (b.endMin - b.startMin) - (a.endMin - a.startMin));

  const positioned = [];
  let cluster = [];
  let clusterEnd = -1;

  const flushCluster = () => {
    if (cluster.length === 0) {
      return;
    }
    const colEndTimes = [];
    for (const item of cluster) {
      let colIndex = colEndTimes.findIndex((endTime) => endTime <= item.startMin);
      if (colIndex === -1) {
        colIndex = colEndTimes.length;
        colEndTimes.push(item.endMin);
      } else {
        colEndTimes[colIndex] = item.endMin;
      }
      item.col = colIndex;
    }
    const totalCols = Math.max(colEndTimes.length, 1);
    for (const item of cluster) {
      positioned.push({
        event: item.event,
        startMin: item.startMin,
        endMin: item.endMin,
        col: item.col,
        totalCols
      });
    }
    cluster = [];
    clusterEnd = -1;
  };

  for (const item of items) {
    if (cluster.length === 0 || item.startMin < clusterEnd) {
      cluster.push(item);
      clusterEnd = Math.max(clusterEnd, item.endMin);
    } else {
      flushCluster();
      cluster.push(item);
      clusterEnd = item.endMin;
    }
  }
  flushCluster();

  return positioned;
};
