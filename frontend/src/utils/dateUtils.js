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
