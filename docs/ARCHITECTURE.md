# Chronos - System Architecture & Program Algorithm

## 1. High-Level Architecture

Chronos is split into two independent services backed by MongoDB and orchestrated via Docker Compose:

- **`frontend/` (React + Redux Toolkit SPA):** Built with Vite and served in production via Nginx (`frontend/nginx.conf`), which handles client-side SPA routing and proxies `/api/*` requests to the backend service.
- **`backend/` (Node.js + Express 5 REST API):** Exposes `/api/auth`, `/api/calendars`, `/api/events`, and `/api/holidays`, connecting to MongoDB through Mongoose.
- **`mongodb` (MongoDB 7.0):** Persists users, calendars, and events on a Docker volume (`mongo-data`).

---

## 2. Database Entities

### User (`backend/src/models/User.js`)
- `name`, `email` (unique), `password` (bcrypt hashed via Mongoose pre-save hook)
- `region` (2-letter ISO country code, default `UA`)
- `defaultEventColor` (hex string, default `#3b82f6`)

### Calendar (`backend/src/models/Calendar.js`)
- `name`, `description`, `color`, `owner` (`User` ref)
- `isDefault` (boolean; true for the auto-created `Main` calendar)
- `isVisible` (boolean; locked `true` when `isDefault` is `true`)
- `sharedWith`: `[{ user: ObjectId, role: 'editor' | 'viewer', color: HexColor }]`

### Event (`backend/src/models/Event.js`)
- `title`, `description`, `calendarId` (`Calendar` ref), `creatorId` (`User` ref)
- `type`: `'arrangement' | 'reminder' | 'task'`
- `startDate`, `endDate`, `allDay`, `color`
- Category-specific fields:
  - `arrangement`: `location`, `attendees: [{ email, status }]`
  - `reminder`: `remindMinutesBefore`
  - `task`: `status` (`'pending' | 'completed'`), `priority` (`'low' | 'medium' | 'high'`)
- `notes`: `[{ author, authorName, text, createdAt }]`

---

## 3. End-to-End Program Algorithm

1. **Startup & Configuration**
   - `backend/src/server.js` loads environment variables, connects to MongoDB via `connectDB()`, and starts the Express HTTP server.
   - Centralized middleware in `backend/src/app.js` parses JSON, mounts API routes, handles 404s, and normalizes Mongoose/JWT/validation errors in `errorMiddleware.js` so unhandled errors never crash the process.

2. **Authentication & Default Calendar Provisioning**
   - When a user submits `RegisterPage`, `POST /api/auth/register` validates inputs, hashes the password, saves the `User`, and automatically creates a default `Main` calendar (`isDefault: true`, `isVisible: true`) before returning a 7-day JWT token.
   - `axiosClient.js` attaches `Authorization: Bearer <token>` to every subsequent API call; `ProtectedRoute.jsx` guards `/` and `/events/new`.

3. **Calendar & Holiday Loading**
   - On entering `CalendarPage`, Redux dispatches `fetchCalendars()`, `fetchEvents()`, and `fetchHolidays({ year, countryCode: user.region })`.
   - `GET /api/calendars` returns all calendars owned by the user or shared with them in `sharedWith`.
   - `GET /api/holidays` queries `holidayClient.js`, which caches and normalizes Nager.Date public holidays for the user's selected region (returning an empty list gracefully if offline).

4. **Filtering & Calendar Grid Rendering**
   - `CalendarPage.jsx` computes `visibleEvents` by intersecting:
     1. Events belonging to calendars marked visible (or `isDefault: true`),
     2. Events matching enabled category toggles (`arrangement`, `reminder`, `task`, `holiday`),
     3. Optional debounced `searchQuery` matching `title`, `description`, or `location`.
   - Depending on `ui.viewMode`:
     - **`MonthView`:** Renders a 6x7 grid with ISO week numbers (`getISOWeekNumber`) and clickable day cells.
     - **`WeekView`:** Renders an explicit week number corner badge (`W<num>`), an all-day/holiday row, and 24 hourly slots where timed events are positioned and height-scaled proportionally to `(endDate - startDate)`.
     - **`YearView`:** Renders 12 mini-month cards with event indicator dots.

5. **Dual Event Creation & Collaboration**
   - **Inline Modal (`EventModal.jsx`):** Clicking blank space in Month/Week/Year view pre-fills `startDate` (and `+60m` `endDate` for `arrangement`) and saves via `POST /api/events` without leaving the page.
   - **Dedicated Page (`CreateEventPage.jsx`):** Clicking **Create Event** in `Navbar` navigates to `/events/new`, allowing full configuration before saving and redirecting back to `/`.
   - **Permissions & Sharing:** Only `owner` or `editor` collaborators can create or edit events on a calendar. Deletion is permitted for the calendar `owner` or the `editor` who created the event (`creatorId`). When a collaborator creates an event, its default color uses their `sharedWith.color` unless overridden.
   - **Invitations & Notes:** Adding attendee emails triggers `emailService.js` (`GET /api/events/notifications/outbox` exposes sent/received previews in `NotificationBell.jsx`). Collaborators can discuss events in `EventNotesFeed.jsx` (`POST /api/events/:id/notes`).

6. **Live Notifications**
   - `NotificationBell.jsx` evaluates events within a 24-hour horizon every 30 seconds. When `now >= startDate - remindMinutesBefore`, it displays an in-app toast alert and, if permission is granted, dispatches a browser `Notification`.
