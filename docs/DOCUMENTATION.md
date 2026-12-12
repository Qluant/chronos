# Chronos - Documentation

This document records progress across each project stage, and summarizes technical decisions.

## 1. Act: Basic (Stage Progress)

- **Phase 1 — Foundation & Docker:** Initialized `backend/` (Express + Mongoose), `frontend/` (Vite + React + Redux Toolkit), Dockerfiles, Nginx reverse-proxy configuration, and `docker-compose.yml` with zero npm vulnerabilities.
- **Phase 2 — Backend Core & Business Logic:** Built `User`, `Calendar`, and `Event` models; JWT auth with auto-created `Main` calendar; calendar sharing & permissions; event CRUD, search, filtering, and Nager.Date national holiday fetching with fallback support.
- **Phase 3 — Frontend State & Responsive Layout:** Implemented Redux slices (`auth`, `calendars`, `events`, `ui`), Axios JWT interceptors, responsive `Navbar` (debounced search + region profile modal), `Sidebar`, `LoginPage`, and `RegisterPage`.
- **Phase 4 — Calendar Views & Dual Event Creation:** Built `WeekView` (with ISO week numbers and duration-scaled event slots), `MonthView`, and `YearView`, plus both inline modal creation on blank slot click (`EventModal`) and dedicated page creation (`/events/new` via `CreateEventPage`).
- **Phase 5 — Collaboration & Holidays:** Added calendar sharing dialog (`Share2`), collaborator event color selection (`myColor`), creator attribution on event details, and runtime holiday region switching.

---

## 2. Act: Creative (Stage Progress)

- **Phase 6 — Creative Enhancements:**
  - **Notification Center & Email Preview Outbox:** Added `NotificationBell.jsx` with 24-hour upcoming event alerts, browser notification permission toggle, and an Email Previews tab backed by `GET /api/events/notifications/outbox`.
  - **Event Discussion Mini-Chat:** Added `notes` subdocuments on events (`POST /api/events/:id/notes`) and `EventNotesFeed.jsx` inside `EventModal` so collaborators can exchange notes directly on shared events.
- **Phase 7 — Containerization, Testing & Quality Audit:**
  - Hardened `docker-compose.yml` with MongoDB and backend healthchecks and updated `backend/Dockerfile` to run as non-root `USER node`.
  - Added mobile horizontal scroll support for `MonthView`, added `frontend/tests/dateUtils.test.js`, and verified zero lint warnings, zero deprecation warnings, zero code comments, and zero `npm audit` vulnerabilities.


---


## Screenshots

**Month view**

![Month view](screenshots/month-view.png)

**Create event page**

![Create event](screenshots/create-event.png)

**Year view**

![Year view](screenshots/year-view.jpg)
