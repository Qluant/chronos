# Chronos - Project Implementation Plan & Architecture

## 1. Project Overview & Guiding Constraints

### 1.1 Objectives
Chronos is a full-stack time management and calendar system developed as a semester project. The project must:
- Implement all core business logic (Act: Basic) and extensible creative features (Act: Creative).
- Satisfy Challenge-Based Learning (CBL) documentation standards (Engage, Investigate, Act, Document, Share).
- Be prepared for peer assessment and live technical defense (target grade: 90+/100).

### 1.2 Development Rules & Code Guidelines
- **AI Rule & Permissions:** All code modifications and architectural changes must be explained in detail and approved before execution.
- **No Code Comments:** In-code comments are strictly prohibited across frontend and backend code unless explicitly requested by the student.
- **Code Style & Persona:** The codebase must reflect the work of a high-quality, strong Junior Fullstack Developer (clean, modular, robust error handling, adhering to Airbnb React/JSX, Google HTML/CSS, Node.js and MongoDB best practices, but avoiding over-engineered enterprise abstractions).
- **Zero Warnings & Zero Vulnerabilities:** Strict requirement of 0 npm audit vulnerabilities and 0 deprecation/runtime warnings across dependencies, scripts, and build pipelines.
- **Specification Precedence:** Official PDF specifications take strict precedence over any informal scenario if discrepancies arise.

---

## 2. Proposed Project Structure

```
chronos/
├── docker-compose.yml              # Root Docker Compose orchestrating all services
├── .gitignore                      # Git ignore rules for node_modules, .env, build outputs
├── README.md                       # Project overview, launch guide, screenshots, CBL summary
│
├── docs/                           # Documentation and Challenge-Based Learning reports
│   ├── Chronos.pdf                 # Original assignment specification
│   ├── project_requirements_official.md
│   ├── plan.md                     # Current detailed implementation plan
│   └── restricted/                 # Internal development guidance (gitignored for submission)
│       ├── AI_intructions.md
│       ├── project_requirements_unofficial.md
│       ├── history.md
│       └── TODO
│
├── backend/                        # Node.js & Express REST API
│   ├── Dockerfile                  # Production-ready Node.js containerfile
│   ├── package.json                # Explicit pinned dependencies (0 vulnerabilities)
│   ├── .env.example                # Template for environment variables (PORT, MONGO_URI, JWT_SECRET, etc.)
│   ├── src/
│   │   ├── server.js               # HTTP server listener and DB connection initialization
│   │   ├── app.js                  # Express application setup, middlewares, route mounting
│   │   ├── config/
│   │   │   └── db.js               # Mongoose connection logic with retry and connection events
│   │   ├── models/                 # Mongoose schemas & models
│   │   │   ├── User.js             # User credentials, profile, preferences
│   │   │   ├── Calendar.js         # Calendar entity (default/custom, color, description, shared users)
│   │   │   └── Event.js            # Base event (type: arrangement, reminder, task; dates, status, color)
│   │   ├── routes/                 # Express route definitions
│   │   │   ├── authRoutes.js       # /api/auth (register, login, me)
│   │   │   ├── calendarRoutes.js   # /api/calendars (CRUD, sharing, holidays)
│   │   │   ├── eventRoutes.js      # /api/events (CRUD, search, filtering)
│   │   │   └── holidayRoutes.js    # /api/holidays (national holidays proxy/fetcher)
│   │   ├── controllers/            # Request handlers and business logic orchestration
│   │   │   ├── authController.js
│   │   │   ├── calendarController.js
│   │   │   ├── eventController.js
│   │   │   └── holidayController.js
│   │   ├── middlewares/            # Custom Express middlewares
│   │   │   ├── authMiddleware.js   # JWT authentication & req.user attachment
│   │   │   ├── errorMiddleware.js  # Centralized error handler (no server crashes)
│   │   │   └── validateMiddleware.js # Input validation handling
│   │   └── utils/                  # Helper utilities
│   │       ├── emailService.js     # Nodemailer / mock email sender for invitations
│   │       └── holidayClient.js    # Client fetching public holiday API (e.g., Nager.Date API)
│   └── tests/                      # Unit & integration tests
│
└── frontend/                       # React + Redux SPA (Vite-powered)
    ├── Dockerfile                  # Multi-stage Dockerfile (build + Nginx static server)
    ├── nginx.conf                  # Nginx configuration for SPA routing & API proxying
    ├── package.json                # Pinned dependencies (React, Redux Toolkit, React-Router, etc.)
    ├── vite.config.js              # Vite configuration with proxying
    ├── index.html                  # HTML entry point (strictly valid tags: <head>, <body>)
    └── src/
        ├── main.jsx                # Application root entry point
        ├── App.jsx                 # Route definitions and layout wrapper
        ├── api/                    # Axios / Fetch client configured with interceptors
        │   └── axiosClient.js
        ├── store/                  # Redux Toolkit store and slices
        │   ├── store.js            # ConfigureStore
        │   ├── slices/
        │   │   ├── authSlice.js    # Auth state (user, token, login/register status)
        │   │   ├── calendarSlice.js# Calendars list, active/visible filters, holidays
        │   │   ├── eventSlice.js   # Events list, selected event, search query, loading
        │   │   └── uiSlice.js      # View mode (week/month/year), modal visibility, toasts
        ├── components/             # Reusable UI components
        │   ├── common/             # Buttons, Inputs, Modals, Navbar, Sidebar
        │   │   ├── Navbar.jsx
        │   │   ├── Sidebar.jsx
        │   │   ├── Modal.jsx
        │   │   └── FormInput.jsx
        │   └── calendar/           # Calendar view components
        │       ├── CalendarHeader.jsx # View switch (week/month/year), navigation, search bar
        │       ├── MonthView.jsx   # Grid of month days
        │       ├── WeekView.jsx    # Hourly grid with week numbers displayed
        │       ├── YearView.jsx    # Year overview grid
        │       ├── EventItem.jsx   # Rendered event card / badge with duration and color
        │       ├── EventModal.jsx  # Inline quick event creation / preview on cell click
        │       └── CalendarList.jsx# Calendar manager (visibility toggles, colors, delete)
        ├── pages/                  # Page-level route views
        │   ├── LoginPage.jsx       # User login page
        │   ├── RegisterPage.jsx    # User registration page
        │   ├── CalendarPage.jsx    # Main dashboard view
        │   └── CreateEventPage.jsx # Dedicated full-page event creation route (via button)
        └── styles/                 # Modular CSS / SCSS or clean CSS variables
```

---

## 3. Phased Implementation Roadmap

### Phase 1: Environment Setup & Foundation
1. Initialize repository configs (`.gitignore`, standard editor settings).
2. Configure `backend/`:
   - Initialize package.json with strictly audited, modern, non-deprecated dependencies (Express 4/5 stable, Mongoose, cors, dotenv, bcryptjs, jsonwebtoken, express-validator).
   - Ensure 0 npm audit vulnerabilities.
3. Configure `frontend/`:
   - Initialize Vite + React application.
   - Install Redux Toolkit, React-Redux, React-Router-DOM, Axios, Lucide-React/CSS icons.
   - Audit and confirm 0 npm vulnerabilities.
4. Establish Docker baseline:
   - Setup `backend/Dockerfile` and `frontend/Dockerfile`.
   - Setup `docker-compose.yml` with MongoDB service, backend, and frontend.

### Phase 2: Backend Core Models & Business Logic
1. **Database Connection:**
   - Reliable MongoDB connection via Mongoose with graceful disconnects and error handling.
2. **User Authentication & Default Calendar Provisioning:**
   - User schema (email, password hash, name, region/country code for holidays).
   - Upon registration, automatically generate a default "Main" calendar (flagged `isDefault: true`, non-deletable).
   - JWT-based auth tokens and password hashing via bcrypt.
3. **Calendar Management API:**
   - CRUD for custom calendars (name, description, color, visibility).
   - Built-in holiday calendar generator based on user's region (fetching external Nager.Date API).
   - Sharing logic: invite users by email to collaborate on a calendar; permissions management (viewer / editor / owner).
4. **Event Management API:**
   - Event schema fields: `title`, `description`, `calendarId`, `startDate`, `endDate`, `allDay`, `type` (`arrangement`, `reminder`, `task`), `color`, `creatorId`, `assignedTo`, `status` (`pending`, `completed`), `attendees` (emails).
   - Default duration logic for `arrangement` (e.g. 60 minutes).
   - Filtering and search endpoints (by date range, category, text search, calendar IDs).
   - Deletion rights validation (owner vs collaborator permissions).

### Phase 3: Frontend State Architecture & Layout
1. **Redux Store Setup:**
   - Store slices: `auth`, `calendars`, `events`, `ui`.
   - Async thunks for authentication, calendar operations, and event operations.
2. **Layout & Responsive Shell:**
   - Mobile and desktop responsive design (Sidebar, Header, Calendar Container).
   - Search bar in header with instant debounced filtering.
   - View selector: Week (with week numbers), Month, Year.
3. **Authentication Flows:**
   - Register view with region selection.
   - Login view with error validation alerts.

### Phase 4: Calendar Views & Interactive Workflows
1. **Core Calendar Logic:**
   - Pure JS date calculation helpers (clean, lightweight without heavy deprecated libraries).
   - Month View: 7x5/6 grid with date cells and multi-day / timed event chips.
   - Week View: Day columns, hourly time slots, explicit Week Number display.
   - Year View: 12-month bird's eye view.
2. **Dual Event Creation Workflows:**
   - *Workflow A (Inline Modal):* Clicking a blank slot in Month/Week view opens an inline modal pre-filled with the selected date/time; saves without redirect.
   - *Workflow B (Dedicated Page):* Clicking the "Create Event" button navigates to `/events/new` route with a comprehensive creation form.
3. **Event Preview & Management:**
   - Click on any event opens an inspector popover/modal displaying event details, category-specific fields, and edit/delete actions according to permissions.
4. **Calendar Filter Controls:**
   - Sidebar toggles to show/hide specific calendars and categories (arrangement, reminder, task, national holidays).

### Phase 5: Collaboration, Sharing & Holidays
1. **Calendar Sharing:**
   - UI dialog to share a calendar by entering an email.
   - Collaborative event creation on shared calendars with user attribution and custom event color choices.
2. **National Holidays Integration:**
   - Display regional holidays on the dedicated holiday calendar layer.

### Phase 6: Creative Enhancements (Act: Creative)
1. **Notification System:**
   - Browser push notifications / in-app reminder alerts for upcoming arrangements and tasks.
   - Email invitation preview mechanism.
2. **Event Activity / Mini-Chat:**
   - Simple discussion/note feed attached to shared events for collaborative planning.

### Phase 7: Containerization, Testing & Code Quality Audit
1. Run `npm audit` and eliminate any vulnerabilities in all subprojects.
2. Test end-to-end Docker Compose startup (`docker compose up --build`).
3. Verify responsive layout on mobile, tablet, and desktop breakpoints.
4. Ensure absence of comments in application code per rule requirements.

### Phase 8: Documentation & Challenge-Based Learning (CBL)
1. Write primary `README.md` containing:
   - Project description and features.
   - Architecture diagram and algorithm flow.
   - Prerequisites, installation, and Docker one-command launch instructions.
   - Screenshots and demo previews.
2. Document CBL phases (Engage, Investigate, Act) for peer grading and technical defense readiness.
