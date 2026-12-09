const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const { resolveDefaultEndDate } = require('../src/controllers/eventController');
const { getUserCalendarRole } = require('../src/controllers/calendarController');
const { errorHandler } = require('../src/middlewares/errorMiddleware');
const { sendEventInvitations, sendEventReminderEmail } = require('../src/utils/emailService');
const { fetchHolidaysByYearAndCountry } = require('../src/utils/holidayClient');

const makeRequest = (server, method, path, body = null, headers = {}) =>
  new Promise((resolve, reject) => {
    const address = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      ...headers
    };
    if (payload) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: address.port,
        path,
        method,
        headers: reqHeaders
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            body: data ? JSON.parse(data) : null
          });
        });
      }
    );

    req.on('error', reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });

describe('Chronos Backend Core Logic & API', () => {
  const server = app.listen(0);

  after(() => {
    server.close();
  });

  it('responds with 200 on GET /api/health', async () => {
    const res = await makeRequest(server, 'GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.service, 'chronos-backend');
  });

  it('returns 404 on unknown API route', async () => {
    const res = await makeRequest(server, 'GET', '/api/nonexistent');
    assert.equal(res.status, 404);
  });

  it('validates registration payload with 400 on missing fields', async () => {
    const res = await makeRequest(server, 'POST', '/api/auth/register', {
      email: 'bad-email',
      password: '123'
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
    assert.ok(Array.isArray(res.body.details));
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const calRes = await makeRequest(server, 'GET', '/api/calendars');
    const eventRes = await makeRequest(server, 'GET', '/api/events');
    const outboxRes = await makeRequest(server, 'GET', '/api/events/notifications/outbox');
    const invRes = await makeRequest(server, 'GET', '/api/events/invitations');
    assert.equal(calRes.status, 401);
    assert.equal(eventRes.status, 401);
    assert.equal(outboxRes.status, 401);
    assert.equal(invRes.status, 401);
  });

  it('sets 60-minute default duration for arrangement events', () => {
    const start = new Date('2026-12-01T10:00:00.000Z');
    const end = resolveDefaultEndDate('arrangement', start, null);
    assert.equal(end.getTime() - start.getTime(), 60 * 60 * 1000);
  });

  it('keeps start date as end date when omitted for reminders and tasks', () => {
    const start = new Date('2026-12-01T10:00:00.000Z');
    const reminderEnd = resolveDefaultEndDate('reminder', start, null);
    const taskEnd = resolveDefaultEndDate('task', start, null);
    assert.equal(reminderEnd.getTime(), start.getTime());
    assert.equal(taskEnd.getTime(), start.getTime());
  });

  it('resolves calendar roles for owner, editor, viewer, and outsiders', () => {
    const calendar = {
      owner: 'user-1',
      sharedWith: [
        { user: 'user-2', role: 'editor' },
        { user: 'user-3', role: 'viewer' }
      ]
    };
    assert.equal(getUserCalendarRole(calendar, 'user-1'), 'owner');
    assert.equal(getUserCalendarRole(calendar, 'user-2'), 'editor');
    assert.equal(getUserCalendarRole(calendar, 'user-3'), 'viewer');
    assert.equal(getUserCalendarRole(calendar, 'user-999'), null);
  });

  it('formats mongoose CastError and duplicate key errors cleanly', () => {
    const makeRes = () => {
      const out = { statusCode: null, payload: null, headersSent: false };
      out.status = (code) => {
        out.statusCode = code;
        return out;
      };
      out.json = (data) => {
        out.payload = data;
        return out;
      };
      return out;
    };

    const castRes = makeRes();
    errorHandler({ name: 'CastError' }, {}, castRes, () => {});
    assert.equal(castRes.statusCode, 400);

    const dupRes = makeRes();
    errorHandler({ code: 11000, keyPattern: { email: 1 } }, {}, dupRes, () => {});
    assert.equal(dupRes.statusCode, 409);
  });

  it('deduplicates and normalizes attendee email invitations', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    const records = await sendEventInvitations({
      event: { _id: 'evt1', title: 'Team Sync', type: 'arrangement', startDate: '2026-12-02T09:00:00Z' },
      inviter: { name: 'Owner', email: 'owner@example.com' },
      emails: ['Friend@Example.com', 'friend@example.com', 'invalid']
    });
    const reminderEntry = await sendEventReminderEmail({
      event: { _id: 'evt1', title: 'Team Sync', type: 'reminder', startDate: '2026-12-02T09:00:00Z' },
      recipientEmail: 'friend@example.com'
    });
    process.env.NODE_ENV = originalEnv;
    assert.equal(records.length, 1);
    assert.equal(records[0].to, 'friend@example.com');
    assert.equal(reminderEntry.type, 'event_reminder');
    assert.equal(reminderEntry.to, 'friend@example.com');
  });

  it('normalizes holiday API responses cleanly', async () => {
    const originalFetch = global.fetch;
    global.fetch = async () => ({
      ok: true,
      json: async () => [
        { date: '2026-01-01', localName: 'Новий рік', name: "New Year's Day" }
      ]
    });

    const holidays = await fetchHolidaysByYearAndCountry(2026, 'UA');
    global.fetch = originalFetch;

    assert.equal(holidays.length, 1);
    assert.equal(holidays[0].type, 'holiday');
    assert.equal(holidays[0].isHoliday, true);
    assert.equal(holidays[0].countryCode, 'UA');
  });
});
