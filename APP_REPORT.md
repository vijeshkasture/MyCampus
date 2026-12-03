# MyCampus — Detailed Application Report

## 1. Executive Summary

**MyCampus** is a campus-event discovery and personal planning web application. It brings campus event listings, RSVPs, registration deadlines, preparation tasks, and event announcements into one student-facing interface. Students can browse a fictional campus event catalog, keep track of events they have joined, and organize the work they need to complete before an event.

The application also includes an AI-assisted importer for extracting event information from flyers and text announcements, a campus-focused chat assistant, editable student preferences, and sample demo accounts for exploring different use cases.

MyCampus is a full-stack web application:

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Python, FastAPI, SQLAlchemy
- **Database:** SQLite
- **AI integrations:** Provider abstraction for Google Gemini and OpenAI; rule-based/manual-review behavior is available when no provider is configured

The supplied demo accounts and campus records are fictional. The authentication experience is a lightweight demonstration system, not a production identity-management service.

---

## 2. The Problem It Addresses

Campus event details are often spread across posters, club messages, email announcements, and separate event pages. Important information—such as when an event takes place, where it is held, when registration closes, or what to bring—can be easy to miss.

MyCampus aims to make this information easier to act on by providing:

1. A searchable event directory.
2. A personal view of saved, registered, waitlisted, and attended events.
3. A chronological view of events, registration deadlines, and preparation tasks.
4. An event checklist and task-tracking workflow.
5. A way to turn flyer or announcement details into an editable event draft.

---

## 3. Main User Journey

1. A visitor opens the public landing page and reviews the product overview.
2. The visitor opens the demo login page and either enters credentials or selects one of the example personas to fill the form.
3. After login, the app loads that persona's events, tasks, deadlines, profile, and notifications from the backend.
4. The student reviews the dashboard, browses the catalog, and changes an event's registration status.
5. The student adds a task manually or imports an event announcement/flyer, reviews the extracted fields, and saves the event.
6. The student uses My Events and the Timeline to track their plans and marks preparation tasks complete.
7. Profile and appearance preferences can be changed in Settings. Demo data can be restored from the top navigation.

---

## 4. Application Screens and Features

### 4.1 Public landing page — `/`

The landing page introduces MyCampus and its event-planning use case. It describes the platform's capabilities, presents feature information and FAQs, and provides navigation into the demo login experience. It is available without signing in.

### 4.2 Demo login — `/login`

The login page is designed for evaluation and local demonstrations:

- Presents three selectable sample personas.
- Selecting a persona fills the demo credentials into the form; it does not automatically submit the login.
- Includes email and password fields and a password-visibility control.
- Returns the user to the application after successful login.
- The frontend stores the issued bearer token in browser local storage.

The backend validates the fixed demo accounts and issues signed HMAC-SHA256 session tokens that expire after 24 hours. This is demo authentication, not a general-purpose user registration, password-reset, or production identity system.

### 4.3 Dashboard

The dashboard is the authenticated user's overview and quick-action workspace. It includes:

- A personalized welcome and profile summary.
- Counts for registered events, deadlines, and checklist progress.
- A next-milestone card for the next registered event, with a live countdown.
- Quick actions to create an event, add a task, and open the timeline.
- Event and task summaries, upcoming deadlines, and schedule-conflict information.
- Shortcuts to event discovery and other planning areas.

Some decorative calendar or semester content is presentation data; the real event and task records are loaded from the backend.

### 4.4 Discover Events

The event directory helps students find events that may interest them:

- Displays a featured event when available.
- Filters by event category: **Hackathon**, **Tech Talk**, **Workshop**, **Cultural**, **Career**, **Sports**, and **Academic**.
- Filters by the listed campus venues or virtual events.
- Searches event titles, descriptions, venues, organizers, and tags.
- Shows event details such as organizer, date, time, venue/room, attendee count, capacity, fee, and registration deadline.
- Opens an event detail view and provides a route to update the student's registration status.

### 4.5 My Events

This screen focuses on events that are part of the user's personal list:

- Shows events whose status is not `not_registered`.
- Filters by status: **All Enrolled**, **Registered**, **Waitlisted**, and **Attended**.
- Filters by the same seven event categories.
- Searches the event title, venue, organizer, and tags.
- Offers a shortcut back to Discover and a button to add an event.

### 4.6 Timeline

The timeline combines multiple kinds of planning information in date order:

- Event start dates.
- Registration deadlines.
- Preparation task due dates.
- Filters for all items, events, deadlines, or tasks.
- Visual indicators for event, deadline, and task item types.
- Task completion controls and actions to add events or tasks.
- Event links/details and task associations where available.

The backend also exposes a chronological timeline API. Separately, the screen builds a unified list from the loaded event, deadline, and task data.

### 4.7 AI Event Importer

The importer turns event source material into an editable event draft. It supports:

**Flyer/image mode**

- Upload an image or drag and drop it into the page.
- Accepts PNG, JPEG/JPG, WEBP, and GIF images up to 10 MB.
- Displays a preview and lets the user replace or remove the image.
- Includes sample flyers for trying the interface.
- Sends the image to the backend for vision-based extraction when an AI provider is configured.

**Text announcement mode**

- Accepts pasted announcement text, such as a club message or email.
- Includes sample announcement text.
- Sends text to the backend for structured extraction.

**Extraction review**

- Extracts event fields such as title, category, organizer, start/end date and time, venue, room, description, registration deadline, registration URL, fee, tags, and suggested tasks.
- Displays missing or uncertain fields for the user to check.
- Allows fields to be edited before saving.
- Can create an event and suggested preparation tasks from the reviewed result.
- Reports whether extraction was AI-powered or used the fallback path.

The extraction service validates important output, including date formats, event categories, and URLs. It is instructed not to invent absent details. If a provider is unavailable or fields are missing, users should review and correct the draft themselves. Availability of AI extraction depends on backend environment configuration and provider access.

### 4.8 Settings

Settings groups personalization and account preferences:

- **Profile details:** name, email, student ID, department, year of study, campus/university, and avatar display.
- **Event interests:** toggles for the seven event categories.
- **Appearance:** Light Mode and Night Mode base themes.
- **Accent customization:** seven named accent presets and a custom color picker.
- **Theme reset:** restores the default visual theme and accent.
- **Notification preferences:** event reminders, deadline alerts, event recommendations, and weekly digest.
- **Calendar connection preferences:** Google Calendar, Apple Calendar, and Outlook status toggles.

Profile and preference values are saved through the backend. The theme and accent selection are also stored locally in the browser. Notification and calendar settings are preference controls; the interface does not itself establish email/push delivery or perform a live third-party calendar OAuth/synchronization workflow.

### 4.9 Campus Copilot floating assistant

The floating assistant provides a campus- and MyCampus-focused chat interface:

- Offers suggested questions about hackathons, flyer imports, deadlines, tasks, demo accounts, and themes.
- Can use current page, event totals, registered-event totals, deadlines, tasks, and user context when composing requests.
- Supports opening and minimizing the chat, clearing the conversation, and copying a response.
- Supports a keyboard shortcut: **Ctrl+K** on Windows/Linux or **Cmd+K** on macOS; **Escape** closes it.
- Can return action directives for navigating to an app page or opening the add-event/add-task dialog.

The backend chat prompt limits the assistant to MyCampus and campus-event topics. A configured AI provider is required for provider-powered chat.

### 4.10 Shared interface elements

- Responsive desktop sidebar and mobile navigation.
- Header navigation with user/demo controls and a demo-data reset action.
- Event detail, add-event, and add-task modals.
- Event category badges and event/task cards.
- Toast messages for success, informational, and error feedback.
- Dynamic browser favicon colors based on the selected theme and accent.

---

## 5. Event, Task, and Account Data

### Event records

The event model supports:

- Title, short/full descriptions, category, organizer, and organizer email.
- Optional club logo and a banner image.
- Start/end dates and times.
- Venue, room, virtual-event flag, and optional meeting URL.
- Registration status and registration deadline.
- Fee, attendee count, and optional capacity.
- Tags, speakers, schedule entries, and suggested checklist tasks.
- Optional external URL and featured-event flag.
- Created and updated timestamps.

Registration statuses used by the interface include `not_registered`, `registered`, `waitlisted`, and `attended`.

### Preparation task records

Tasks can be associated with an event or remain general tasks. A task stores a title, optional description, due date/time, priority, category, completion status, and optional event association. Users can create, update, toggle completion, filter, and delete tasks.

### Profile, preferences, and notifications

The SQLite database contains records for student preferences/profile, event notifications, events, and tasks. Notification records can be marked read individually or all at once. Registration deadlines are presented from event deadline data.

### Data persistence and demo isolation

The backend uses SQLAlchemy with SQLite and stores event/task/profile-related records locally. Data is associated with a demo user ID so the included personas have separate working datasets. The backend initializes database tables at startup and seeds sample records when needed. The reset-demo-data action restores the fictional sample datasets.

---

## 6. Demo Personas

The project defines three sample accounts. All use the demo password `demo123`.

| Account | Email | Persona | Example use |
|---|---|---|---|
| Demo 1 | `demo1@mycampus.demo` | Campus Explorer (Jordan Lee) | Discover and attend hackathons, talks, showcases, and other campus events. |
| Demo 2 | `demo2@mycampus.demo` | Event Organizer (Maya Patel) | Explore organizer-oriented events, logistics, schedules, and tasks. |
| Demo 3 | `demo3@mycampus.demo` | AI Feature Tester (Devon Brooks) | Explore flyer/text-import examples and review AI-related event records. |

These are sample personas for demonstration only; they are not real campus accounts.

---

## 7. Backend API Inventory

The FastAPI service provides interactive OpenAPI documentation at `/docs` and includes the following route groups:

### Authentication — `/api/auth`

- `POST /demo-login` — Validate a demo account and issue a session token.
- `GET /me` — Return the current demo user's identity.
- `POST /reset-demo-data` — Restore sample data for the demo personas.
- `GET /admin-check` — Demonstrate that demo users do not have administrator access.

### Events — `/api/events`

- `GET /` — List the current user's events; supports category, registration status, search, limit, and offset.
- `GET /conflicts` — Find schedule conflicts using deterministic date/time overlap logic.
- `GET /{event_id}` — Retrieve one event.
- `POST /` — Create an event after validating its date/time range.
- `PUT /{event_id}` — Update an event and validate its date/time range.
- `PATCH /{event_id}/status` — Update registration status.
- `DELETE /{event_id}` — Delete an event and its associated tasks.

### Tasks — `/api/tasks`

- `GET /` — List tasks; can filter by event and completion state.
- `GET /{task_id}` — Retrieve a task.
- `POST /` — Create a task.
- `PUT /{task_id}` — Update task data.
- `POST /{task_id}/toggle` — Toggle task completion.
- `DELETE /{task_id}` — Delete a task.

### Dashboard and planning

- `GET /api/dashboard/summary` — Return dashboard counts, upcoming registered events, deadlines, tasks, and schedule conflicts.
- `GET /api/timeline` — Return chronological event, registration-deadline, and task entries.
- `GET /api/deadlines` — Return event registration deadlines.

### Profile and preferences

- `GET /api/preferences` and `PUT /api/preferences` — Read and update theme/profile preferences.
- `GET /api/user/profile` and `PATCH /api/user/profile` — Read and update the student profile.

### Notifications

- `GET /api/notifications` — List the current user's notifications.
- `POST /api/notifications/{notification_id}/read` — Mark one notification read.
- `POST /api/notifications/read-all` — Mark all notifications read.

### AI — `/api/ai`

- `GET /status` — Report AI provider configuration and supported inputs.
- `POST /parse-event` — Parse a text announcement into event fields.
- `POST /parse-image` — Extract event details from an image/flyer.
- `POST /assistant-chat` — Chat with the campus assistant.

Except for status/health-style routes, application data routes use the demo bearer-token identity where required.

---

## 8. Technical Architecture

### Frontend

- React 18 and TypeScript provide the single-page application UI.
- Vite runs the development server and builds production assets.
- Tailwind CSS and project styles provide responsive layouts and theme styling.
- React context providers manage authentication, theme, event/task state, and notifications.
- A typed API client sends requests to the backend and attaches the saved bearer token.

### Backend

- FastAPI defines REST endpoints and generated API documentation.
- Pydantic schemas validate and serialize requests/responses.
- SQLAlchemy maps event, task, profile/preferences, and notification records to SQLite.
- A scheduler service provides deterministic event-time validation and overlap detection.
- The AI service adapts to configured Gemini or OpenAI providers and provides a transparent fallback mode.

### Local service URLs

When started with the project's default development configuration:

- Frontend: `http://localhost:5173`
- Backend API: `http://127.0.0.1:8000`
- Interactive API docs: `http://127.0.0.1:8000/docs`
- Health endpoint: `http://127.0.0.1:8000/health`

---

## 9. Configuration and Running

### Requirements

- Node.js (the project documentation specifies Node.js 18 or later).
- Python 3.11 or later is specified in the project documentation; check the actual dependency compatibility for the Python version used on a particular machine.

### Start the backend (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Start the frontend (in a second terminal)

```powershell
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

The frontend uses `VITE_API_BASE_URL` to locate the backend and defaults to `http://127.0.0.1:8000`. AI extraction/chat provider credentials belong in the backend environment file, not in the frontend. Do not publish real API keys or signing secrets.

---

## 10. Security, Privacy, and Scope

- Demo sessions are signed and expire after 24 hours.
- Backend data access is associated with the authenticated demo persona.
- CORS permits the configured local development origins.
- The project provides fictional sample data for demonstration; it is not intended to collect real student information in its current form.
- The demo login uses fixed sample credentials and a fallback signing secret in code unless configured. Replace demo authentication and configure a strong secret before any non-demo deployment.
- Third-party AI requests require provider configuration and send the relevant announcement/image/chat content to that configured provider. Users should not submit private student information in a public/demo setup.
- The repository excludes local environment files and database/build/dependency artifacts through `.gitignore`; keep secrets out of source control.

---

## 11. Implementation Notes and Boundaries

This report describes what is present in the codebase and distinguishes implemented workflows from interface preferences:

1. **Theme options:** the code currently implements two base themes—Light Mode and Night Mode—plus seven accent presets and a custom accent picker. Some older project overview wording describes four themes; that does not match the current theme definitions.
2. **Calendar connections:** Google, Apple, and Outlook controls currently save/display preference state. They do not implement a real account authorization or event synchronization flow.
3. **Notification options:** the Settings screen stores notification preferences, while the app has an in-app notification list/read state. External email delivery, browser push delivery, and a scheduled weekly digest are not established by those preference toggles alone.
4. **AI capability:** event extraction and assistant chat depend on configured provider credentials, network availability, and provider limits. The importer supports a fallback/manual-review path and highlights missing information; AI results should still be reviewed before saving.
5. **Authentication scope:** the included fixed demo accounts are for evaluation and local demonstration, not production multi-user identity management.
6. **Sample data:** personas, events, venues, and student profiles are demonstration records and should not be treated as real university information.

---

## 12. Project Testing

The repository includes backend tests covering demo authentication, API endpoints, AI import behavior, provider selection, and SQLite persistence. The frontend production bundle can be checked with:

```powershell
npm run build
```

The detailed backend test commands are listed in the root `README.md` and `backend/README.md`.

---

## 13. Short Project Description

**MyCampus is a full-stack campus event planner that helps students discover events, manage RSVPs and registration deadlines, organize preparation tasks, and convert event flyers or announcements into editable event records with AI assistance. It includes a personalized dashboard, event catalog, enrolled-events view, chronological timeline, profile/theme settings, campus-focused assistant, persistent SQLite backend, and fictional demo accounts.**
