# Plan It

Plan It is a full-stack time management and collaborative event calendar application built with **Node.js**, **Express**, **MongoDB/Mongoose**, **React**, **Redux Toolkit**, and **Docker**.

It enables users to organize meetings (`arrangement`), alerts (`reminder`), and actionable items (`task`) across multiple personal and shared calendars, complete with regional national holidays, dual event creation flows, notifications, and event discussion notes.

---

## Features

- **Authentication & Auto-Provisioned Main Calendar:** User registration/login with JWT authentication and automatic creation of a non-deletable, non-hideable `Main` calendar.
- **Multiple Custom & Shared Calendars:** Create, edit, color-code, toggle visibility, and delete custom calendars; share calendars with teammates by email (`editor` or `viewer` roles) with per-collaborator event colors.
- **Regional National Holidays:** Built-in holiday calendar layer synced to the user's selected country via the Nager.Date API (changeable anytime in Profile & Region Settings).
- **Three Event Categories:**
  - **Arrangement:** Timed meetings with a 60-minute default duration, optional location, and email guest invitations.
  - **Reminder:** Point-in-time alerts with configurable lead-time notifications (`remindMinutesBefore`).
  - **Task:** Actionable tasks with `priority` (`low`, `medium`, `high`) and `status` (`pending`, `completed`) toggles.
- **Dual Event Creation Workflows:**
  1. Click any blank date/hour slot on the calendar grid to open an inline quick-create modal without leaving the page.
  2. Click **Create Event** in the top bar to open the dedicated `/events/new` creation page.
- **Multiple Calendar Views:** Switch seamlessly between **Week** (with explicit ISO week numbers and duration-scaled blocks), **Month** (with week numbers), and **Year** views.
- **Search & Filtering:** Instant debounced search bar plus sidebar toggles for individual calendars, national holidays, and event categories.
- **Notifications & Event Mini-Chat:** In-app and optional browser push reminders for upcoming events, an email invitation preview outbox, and a collaborative discussion/notes feed on every event.
- **Responsive Design:** Adapts cleanly across desktop, tablet, and mobile viewports.

---

## Architecture Overview

```mermaid
flowchart LR
    U[Browser / React + Redux SPA] -->|HTTP /api/*| N[Nginx / Vite Dev Proxy]
    N --> B[Express 5 REST API]
    B --> M[(MongoDB 7.0)]
    B --> H[Nager.Date Holidays API]
```

- Detailed system design and program algorithm: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- Challenge-Based Learning (CBL) report & defense guide: [docs/CBL_DOCUMENTATION.md](./docs/CBL_DOCUMENTATION.md)
- Implementation roadmap: [docs/plan.md](./docs/plan.md)

---

## Project Structure

```
chronos/
├── docker-compose.yml          # Orchestrates mongodb, backend, and frontend containers
├── README.md                   # Project documentation and launch guide
├── docs/                       # Specifications, architecture, and CBL reports
├── backend/                    # Node.js / Express REST API & unit tests
│   ├── Dockerfile
│   ├── .env.example
│   └── src/
│       ├── config/             # MongoDB connection setup
│       ├── models/             # User, Calendar, Event Mongoose schemas
│       ├── controllers/        # Auth, Calendar, Event, Holiday business logic
│       ├── routes/             # Express route definitions + input validation
│       ├── middlewares/        # JWT auth, validation, centralized error handling
│       └── utils/              # Holiday API client & email notification service
└── frontend/                   # React + Redux Toolkit SPA (Vite + Nginx)
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── api/                # Axios client with JWT interceptors
        ├── store/              # Redux store & slices (auth, calendars, events, ui)
        ├── components/         # Common shell & calendar views (Week/Month/Year)
        ├── pages/              # Login, Register, CalendarPage, CreateEventPage
        ├── styles/             # Modular responsive CSS
        └── utils/              # Pure JS date & ISO week utilities
```

---

## Requirements & Dependencies

### For Docker Launch (Recommended)
- [Docker](https://www.docker.com/) & Docker Compose v2+

### For Local Development (Without Docker)
- **Node.js:** v22+ (tested on v24.13.1) and **npm**
- **MongoDB:** v7.0+ running locally (or a MongoDB Atlas connection URI)

### Key Packages
- **Backend:** `express`, `mongoose`, `jsonwebtoken`, `bcryptjs`, `express-validator`, `cors`, `dotenv`
- **Frontend:** `react`, `react-dom`, `react-redux`, `@reduxjs/toolkit`, `react-router-dom`, `axios`, `lucide-react`, `vite`

---

## How to Run

### Option 1: One-Command Docker Compose Launch

1. Clone the repository:
   ```bash
   git clone https://github.com/Qluant/chronos.git
   cd chronos
   ```
2. Build and start all services (`mongodb`, `backend`, `frontend`):
   ```bash
   docker compose up --build
   ```
3. Open the app in your browser:
   - **Frontend:** `http://localhost:3000`
   - **Backend API Health Check:** `http://localhost:5000/api/health`

To stop the containers:
```bash
docker compose down
```

### Option 2: Local Development Setup

1. **Configure and start the backend:**
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run dev
   ```
   Update `backend/.env` if needed (`PORT`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`).

2. **Start the frontend in a separate terminal:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://localhost:5000`).

---

## Verification, Tests & Security Audits

Run backend unit tests:
```bash
cd backend
npm test
npm audit
```

Run frontend linter, unit tests, production build, and security audit:
```bash
cd frontend
npm run lint
npm test
npm run build
npm audit
```

---

## Screenshots

> Add live application screenshots under `docs/screenshots/` after launching the containers (`docker compose up --build`) and link them here prior to final public submission:
> - Month View & Sidebar Filters (`docs/screenshots/month-view.png`)
> - Week View with Week Numbers & Duration Blocks (`docs/screenshots/week-view.png`)
> - Inline Quick Create / Event Notes Modal (`docs/screenshots/event-modal.png`)
> - Calendar Sharing & Notifications Center (`docs/screenshots/sharing-notifications.png`)
