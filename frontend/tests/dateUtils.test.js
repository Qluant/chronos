import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  doesEventOverlapDay,
  formatDateTimeLocal,
  getDaysBetween,
  getEventDurationMinutes,
  getISOWeekNumber,
  getMonthGridDays,
  getWeekDays,
  isSameDay,
  layoutDayTimedEvents
} from '../src/utils/dateUtils.js';

describe('Chronos Frontend Date Utilities', () => {
  it('computes ISO week numbers accurately', () => {
    assert.equal(getISOWeekNumber(new Date(2026, 0, 1)), 1);
    assert.equal(getISOWeekNumber(new Date(2026, 11, 1)), 49);
  });

  it('generates 42-cell month grids starting on Monday', () => {
    const grid = getMonthGridDays(2026, 11);
    assert.equal(grid.length, 42);
    assert.equal(grid[0].date.getDay(), 1);
  });

  it('generates 7-day Monday-to-Sunday week lists', () => {
    const days = getWeekDays(new Date(2026, 11, 3));
    assert.equal(days.length, 7);
    assert.equal(days[0].getDay(), 1);
    assert.equal(days[6].getDay(), 0);
  });

  it('calculates day differences and same-day checks', () => {
    const d1 = new Date(2026, 11, 1, 9, 30);
    const d2 = new Date(2026, 11, 5, 18, 15);
    assert.equal(getDaysBetween(d1, d2), 4);
    assert.equal(isSameDay(d1, new Date(2026, 11, 1, 22, 0)), true);
  });

  it('detects multi-day event and holiday overlaps', () => {
    const multiDay = {
      startDate: new Date(2026, 11, 1, 10, 0).toISOString(),
      endDate: new Date(2026, 11, 3, 12, 0).toISOString()
    };
    assert.equal(doesEventOverlapDay(multiDay, new Date(2026, 11, 2)), true);
    assert.equal(doesEventOverlapDay(multiDay, new Date(2026, 11, 4)), false);

    const holiday = { isHoliday: true, date: '2026-12-25' };
    assert.equal(doesEventOverlapDay(holiday, new Date(2026, 11, 25)), true);
  });

  it('enforces 30-minute minimum visual duration and formats local input values', () => {
    const shortReminder = {
      startDate: '2026-12-01T10:00:00.000Z',
      endDate: '2026-12-01T10:00:00.000Z'
    };
    assert.equal(getEventDurationMinutes(shortReminder), 30);
    const formatted = formatDateTimeLocal(new Date(2026, 11, 1, 8, 5));
    assert.equal(formatted, '2026-12-01T08:05');
  });

  it('splits intersecting week events into side-by-side columns like Teams', () => {
    const day = new Date(2026, 11, 9);
    const e1 = {
      _id: '1',
      startDate: new Date(2026, 11, 9, 17, 30).toISOString(),
      endDate: new Date(2026, 11, 9, 18, 30).toISOString()
    };
    const e2 = {
      _id: '2',
      startDate: new Date(2026, 11, 9, 18, 0).toISOString(),
      endDate: new Date(2026, 11, 9, 19, 0).toISOString()
    };
    const e3 = {
      _id: '3',
      startDate: new Date(2026, 11, 9, 10, 0).toISOString(),
      endDate: new Date(2026, 11, 9, 11, 0).toISOString()
    };

    const layout = layoutDayTimedEvents([e1, e2, e3], day);
    const morning = layout.find((item) => item.event._id === '3');
    const firstOverlap = layout.find((item) => item.event._id === '1');
    const secondOverlap = layout.find((item) => item.event._id === '2');

    assert.equal(morning.totalCols, 1);
    assert.equal(morning.col, 0);
    assert.equal(firstOverlap.totalCols, 2);
    assert.equal(secondOverlap.totalCols, 2);
    assert.notEqual(firstOverlap.col, secondOverlap.col);
  });
});
