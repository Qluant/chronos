# Chronos - Challenge-Based Learning (CBL) Documentation

This document records progress across each Challenge-Based Learning (CBL) stage, answers the investigation guiding questions, and summarizes technical decisions for peer review and project defense.

---

## 1. Engage

- **Big Idea:** Time management.
- **Essential Question:** How can technology help you stay organized and manage your time?
- **Challenge:** Build a simple and powerful full-stack time planner (`chronos`) capable of managing meetings, reminders, tasks, regional holidays, and shared collaborative calendars.
- **Target Architecture Goal:** Design the backend REST API and React/Redux frontend so Chronos can run standalone via Docker Compose or be integrated cleanly into larger projects.

---

## 2. Investigate

### Guiding Questions & Research Findings

1. **What is business logic?**
   Business logic is the set of domain rules that governs how data is created, validated, stored, and shared beyond simple CRUD storage. In Chronos, business logic includes automatically provisioning a non-deletable/non-hideable `Main` calendar on registration, assigning a 60-minute default duration to `arrangement` events, enforcing owner vs. collaborator (`editor`/`viewer`) permissions, and syncing regional national holidays.

2. **Framework & Stack Selection**
   - **Backend:** Node.js + Express (`express`, `mongoose`, `jsonwebtoken`, `bcryptjs`, `express-validator`) provides a lightweight, modular REST API with clear middleware separation.
   - **Frontend:** React + Redux Toolkit + React Router + Vite provides predictable centralized state (`auth`, `calendars`, `events`, `ui`) and responsive views without heavy boilerplate.
   - **Database:** MongoDB + Mongoose fits nested subdocuments cleanly (`sharedWith` collaborators on calendars, `attendees` and `notes` on events).

3. **Technical Differences: Arrangement vs. Reminder vs. Task**
   - **Arrangement:** A time-bounded meeting or scheduled event with both `startDate` and `endDate` (defaulting to a 60-minute duration), optional `location`, and guest `attendees` invited by email.
   - **Reminder:** A point-in-time alert anchored at `startDate` with a `remindMinutesBefore` lead offset that triggers in-app and optional browser notifications.
   - **Task:** An actionable item anchored to a target date with `status` (`pending` / `completed`) and `priority` (`low` / `medium` / `high`).

4. **Process Automation: Advantages & Disadvantages**
   - *Advantages:* Automatic default calendar creation, automatic holiday retrieval, and automated dependency/lint/test checks eliminate repetitive manual steps and catch regressions early.
   - *Disadvantages:* Over-reliance on external APIs or build scripts requires fallback handling (such as caching and offline fallbacks in `holidayClient.js`) when external services are unreachable.

5. **Why Unit Tests Save Development Time**
   Automated unit tests (`node --test`) verify core invariants (ISO week calculation, date overlaps, 60-minute default duration, calendar permission roles, error formatting, and route auth guards) in milliseconds without clicking through the UI manually after every refactor.

6. **Relational vs. Non-Relational Databases**
   Relational databases (PostgreSQL/MySQL) enforce rigid table schemas and foreign-key joins, whereas non-relational document databases (MongoDB) store flexible JSON-like documents. Chronos uses MongoDB so per-event `attendees` and `notes` arrays and per-calendar `sharedWith` rules stay co-located with their parent documents.

7. **Docker Concepts & Traditional Deployment**
   - A **Docker image** is an immutable filesystem template (`backend/Dockerfile`, `frontend/Dockerfile`), and a **Docker container** is a running isolated instance of that image.
   - Unlike installing Node.js, MongoDB, and Nginx directly on the host OS, Docker Compose guarantees identical dependency versions, isolated networking (`mongodb`, `backend`, `frontend`), and single-command startup across every developer and evaluator machine.

### Guiding Activities Completed

- **Days-between date utility:** Implemented `getDaysBetween(date1, date2)` in `frontend/src/utils/dateUtils.js` using normalized start-of-day timestamps (`Math.round((end - start) / 86400000)`).
- **Default arrangement duration:** Configured `DEFAULT_ARRANGEMENT_MS = 60 * 60 * 1000` (60 minutes, matching Google Calendar's default) on both backend (`eventController.js`) and frontend (`EventModal.jsx`, `CreateEventPage.jsx`).
- **Calendar views implementation:** Implemented pure-JS date grid generators (`getMonthGridDays`, `getWeekDays`, `getISOWeekNumber`) powering `MonthView`, `WeekView` (with explicit ISO week numbers and duration-scaled blocks), and `YearView`.
- **Automatic user notifications:** Implemented `NotificationBell.jsx` polling upcoming events on a 30-second interval against each event's `remindMinutesBefore` window, triggering in-app toast banners and optional Web Notifications API alerts.

---

## 3. Act: Basic (Stage Progress)

- **Phase 1 — Foundation & Docker:** Initialized `backend/` (Express + Mongoose), `frontend/` (Vite + React + Redux Toolkit), Dockerfiles, Nginx reverse-proxy configuration, and `docker-compose.yml` with zero npm vulnerabilities.
- **Phase 2 — Backend Core & Business Logic:** Built `User`, `Calendar`, and `Event` models; JWT auth with auto-created `Main` calendar; calendar sharing & permissions; event CRUD, search, filtering, and Nager.Date national holiday fetching with fallback support.
- **Phase 3 — Frontend State & Responsive Layout:** Implemented Redux slices (`auth`, `calendars`, `events`, `ui`), Axios JWT interceptors, responsive `Navbar` (debounced search + region profile modal), `Sidebar`, `LoginPage`, and `RegisterPage`.
- **Phase 4 — Calendar Views & Dual Event Creation:** Built `WeekView` (with ISO week numbers and duration-scaled event slots), `MonthView`, and `YearView`, plus both inline modal creation on blank slot click (`EventModal`) and dedicated page creation (`/events/new` via `CreateEventPage`).
- **Phase 5 — Collaboration & Holidays:** Added calendar sharing dialog (`Share2`), collaborator event color selection (`myColor`), creator attribution on event details, and runtime holiday region switching.

---

## 4. Act: Creative (Stage Progress)

- **Phase 6 — Creative Enhancements:**
  - **Notification Center & Email Preview Outbox:** Added `NotificationBell.jsx` with 24-hour upcoming event alerts, browser notification permission toggle, and an Email Previews tab backed by `GET /api/events/notifications/outbox`.
  - **Event Discussion Mini-Chat:** Added `notes` subdocuments on events (`POST /api/events/:id/notes`) and `EventNotesFeed.jsx` inside `EventModal` so collaborators can exchange notes directly on shared events.
- **Phase 7 — Containerization, Testing & Quality Audit:**
  - Hardened `docker-compose.yml` with MongoDB and backend healthchecks and updated `backend/Dockerfile` to run as non-root `USER node`.
  - Added mobile horizontal scroll support for `MonthView`, added `frontend/tests/dateUtils.test.js`, and verified zero lint warnings, zero deprecation warnings, zero code comments, and zero `npm audit` vulnerabilities.

---

## 5. Document & Share

### Program Algorithm Overview
See [ARCHITECTURE.md](./ARCHITECTURE.md) for the complete end-to-end program algorithm, data models, and API reference.

### LinkedIn Post Draft (Share Stage)

> I'm excited to share **Chronos**, a full-stack time management and collaborative calendar web application built with Node.js, Express, MongoDB, React, Redux Toolkit, and Docker!
>
> **The Challenge:** Building a calendar looks simple at first glance, but handling time ranges, ISO week numbers, duration-scaled weekly blocks, shared calendar permissions, and regional holiday layers requires careful architecture and attention to edge cases.
>
> **How We Solved It:**
> - Designed a modular REST API with JWT auth that automatically provisions a protected `Main` calendar for every new user and syncs national holidays via the Nager.Date API.
> - Implemented dual event creation workflows (quick inline modal on calendar slot click and a dedicated creation page) across `arrangement`, `reminder`, and `task` categories.
> - Added collaborative calendar sharing with per-user event colors, guest email invitations, real-time reminder alerts, and an attached mini-chat note feed per event.
> - Containerized MongoDB, the Express API, and the Nginx-served React SPA with Docker Compose.
>
> **Key Takeaway:** Writing automated tests for date math and API validation rules early saved hours of manual debugging and made refactoring safe. What's your favorite feature in a time planner? Thoughts and feedback are welcome!
>
> `#InnovationCampusKhPI` @Innovation Campus of NTU "KhPI"
