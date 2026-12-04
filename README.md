# 🚀 LaunchPad

All-in-one collaboration hub for hackathon teams, with role-based access, shared planning, tasks, and team updates — available on **Web** and **Android**.

## 📱 Download Android App

Install LaunchPad directly on any Android 8.0+ device from the latest GitHub Release:

- **Direct APK Download:** [`LaunchPad.apk`](https://github.com/Sandip1230/LaunchPad/releases/latest/download/LaunchPad.apk)
- **All Releases & Notes:** [GitHub Releases](https://github.com/Sandip1230/LaunchPad/releases/latest)

To build from source, see [`android/README.md`](android/README.md).

## Features

- **Authentication and authorization**: Google-only sign-in in the app, JWT-based sessions
- **Workspace and project roles**: the workspace owner creates projects and assigns leads; each lead can rename their project and manage its members
- **Project roster**: registered accounts appear for assignment; each project member can have one primary and multiple additional designations
- **Task board**: admins assign work and due dates; members update the status of their own tasks
- **Project milestones**: shared checkpoints with dates and progress tracking
- **Project team hierarchy and profile photos**: project leads appear first, followed by leadership and senior roles before standard, junior, and unassigned members; uploaded profile photos persist across the team
- **Team calendar**: events, task deadlines, and milestones in a month view
- **Announcements and notifications**: active project members receive team messages and announcements in an inbox-first view (leads click **Message team** to compose); members can also message an individual lead, multiple leads, or all project leads directly via **Contact project lead**
- **Activity feed**: a shared timeline of task, milestone, event, announcement, and certification changes
- **Daily role-based quotes**: each teammate and the lead see a role-specific quote that rotates at local midnight
- **Certifications vault**: every member and lead can store Google Drive links for hackathon and event certificates in a shared project database; project leads control member access (`View`, `Comment`, `Edit`) and can edit or remove any certificate
- **Privacy and interface polish**: consent-based UTM attribution, dark/light theme, expandable FAQs, confirmation dialogs, mobile navigation, animated loading pillars, directional page transitions, and back-to-top control

## Tech Stack

| Layer    | Technology                                                       |
| -------- | ---------------------------------------------------------------- |
| Frontend | React, Vite, Tailwind CSS v4, React Router, Framer Motion, Axios |
| Android  | Kotlin, Jetpack Compose, Material Design 3, OkHttp, DataStore    |
| Backend  | Node.js, Express                                                 |
| Database | MongoDB with Mongoose                                            |
| Auth     | Google OAuth 2.0, Credential Manager, JWT, bcryptjs              |

**Theme:** royal blue-grey metallic with gold accents.

## Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 8)
- MongoDB (local or Atlas)

### 1. Clone

```bash
git clone https://github.com/<your-username>/launchpad.git
cd launchpad
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env      # set MONGO_URI, JWT_SECRET, ADMIN_EMAIL, GOOGLE_CLIENT_ID
npm run dev               # http://localhost:5000
npm test                  # runs auth and workflow tests
```

The app's sign-in screen requires Google OAuth. The first Google sign-in from the configured `ADMIN_EMAIL` creates the lead administrator; other Google accounts create member accounts. Password-based auth endpoints and the admin seed script remain available for legacy integrations but are not exposed in the app.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # set VITE_API_URL and VITE_GOOGLE_CLIENT_ID
npm run dev               # http://localhost:5173
```

Create a Google OAuth 2.0 Web application client in Google Cloud Console. Add your local and production app origins to **Authorized JavaScript origins**. Use that same client ID for backend `GOOGLE_CLIENT_ID` and frontend `VITE_GOOGLE_CLIENT_ID`; keep the owner’s Google email in backend `ADMIN_EMAIL`. Restart both services after changing environment values.

## Deploying with Vercel and Render

The frontend is a Vite single-page app for Vercel. The Express API is configured as a Render Blueprint in `render.yaml`. MongoDB must be hosted separately (for example, on MongoDB Atlas); do not use a local `localhost` database URL for deployment.

### Render: deploy the API

1. Create a MongoDB Atlas database and copy its connection URI. Allow connections from Render using the outbound IP ranges shown for your Render service; avoid opening database access to all IPs.
2. In Render, create a **Blueprint** from this repository and use `render.yaml`. The service root is `backend`; the build command is `npm ci`, the start command is `npm start`, and the health check is `/api/health`.
3. Enter the Atlas URI for `MONGO_URI` and the lead’s Google account for `ADMIN_EMAIL`. Render generates `JWT_SECRET` for you. After the service deploys, copy its public URL, such as `https://launchpad-api.onrender.com`.
4. `GOOGLE_CLIENT_ID` can remain unset until the Google OAuth client is created. Sign-in will stay unavailable until OAuth is configured. Add `CLIENT_URL` after Vercel provides the production site URL.

### Vercel: deploy the frontend

1. Import the same repository into Vercel and set **Root Directory** to `frontend`. Use the Vite framework preset, build command `npm run build`, and output directory `dist`. `frontend/vercel.json` provides the SPA route fallback.
2. Add `VITE_API_URL` with the Render API URL plus `/api`, for example `https://launchpad-api.onrender.com/api`. Add `VITE_GOOGLE_CLIENT_ID` after creating the OAuth client; sign-in stays disabled until it is configured.
3. Deploy, copy the production Vercel origin (for example, `https://launchpad-team.vercel.app`), then set that exact origin as `CLIENT_URL` in the Render service and redeploy/restart the API.

The app sign-in screen uses Google authentication only. Set `ADMIN_EMAIL` to the workspace owner's Google account, then use the same Web client ID in Render’s `GOOGLE_CLIENT_ID` and Vercel’s `VITE_GOOGLE_CLIENT_ID`; add the Vercel production origin to Google’s **Authorized JavaScript origins**. The first sign-in with that configured Google account creates the owner account automatically. No redirect URI is required for the popup flow.

The deployment files configure the services, but production readiness still depends on deploying the latest commit and verifying Google sign-in, project membership, role assignment, tasks, certifications, photo uploads, and Atlas connectivity against the live environment.

## Environment Variables

### Backend (`backend/.env`)

| Variable                                            | Description                      |
| --------------------------------------------------- | -------------------------------- |
| `PORT`                                            | API port (default 5000)          |
| `MONGO_URI`                                       | MongoDB connection string        |
| `JWT_SECRET`                                      | Secret used to sign tokens       |
| `JWT_EXPIRES_IN`                                  | Token lifetime (e.g. `7d`)     |
| `CLIENT_URL`                                      | Allowed frontend origin for CORS |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Web client ID |
| `ADMIN_EMAIL` | Google account that becomes the lead administrator |
| `ADMIN_NAME`, `ADMIN_PASSWORD` | Optional legacy password-based admin seed; not used by the app sign-in screen |

### Frontend (`frontend/.env`)

| Variable         | Description                                          |
| ---------------- | ---------------------------------------------------- |
| `VITE_API_URL` | API base URL (default `http://localhost:5000/api`) |
| `VITE_GOOGLE_CLIENT_ID` | Same Google OAuth 2.0 Web client ID as the backend |

## API Reference

| Method | Endpoint                  | Access  | Description                           |
| ------ | ------------------------- | ------- | ------------------------------------- |
| POST   | `/api/auth/register`    | Public  | Legacy password registration API (not exposed in the app) |
| POST   | `/api/auth/login`       | Public  | Legacy password login API (not exposed in the app) |
| POST   | `/api/auth/admin/login` | Public  | Legacy admin password API (not exposed in the app) |
| POST   | `/api/auth/google` | Public | Verify Google sign-in and create or authenticate an account |
| GET    | `/api/auth/me`          | Private | Current user                          |
| GET/POST | `/api/projects` | Private / workspace owner | List projects or create a project with an initial lead |
| PATCH | `/api/projects/:projectId` | Project lead / owner | Rename a project |
| PATCH | `/api/projects/:projectId/lead` | Workspace owner | Transfer project lead access |
| GET | `/api/projects/:projectId/members` | Project lead / owner | List project members |
| GET    | `/api/users`            | Project lead / owner | List registered users (`?post=`, `?search=`) |
| GET    | `/api/users/posts`      | Project lead / owner | Assignable designations |
| PATCH  | `/api/users/:id/post`   | Project lead / owner | Assign a primary designation |
| PATCH  | `/api/users/:id/designations` | Project lead / owner | Set additional designations |
| PATCH  | `/api/users/:id/status` | Project lead / owner | Pause or activate project access |
| DELETE | `/api/users/:id`        | Project lead / owner | Remove a member from the active project |
| POST | `/api/profile/photo` | Private | Upload a profile photo (JPEG, PNG, or WebP; maximum 2 MB) |
| GET | `/api/certifications` | Project member | List project certificate Drive links and caller access permissions |
| POST | `/api/certifications` | Project member | Upload a Google Drive / certificate link to the project vault |
| PATCH | `/api/certifications/:id` | Lead or `Edit` access | Update a certificate entry |
| DELETE | `/api/certifications/:id` | Lead (any) or `Edit` (own) | Remove a certificate entry |
| POST/DELETE | `/api/certifications/:id/comments` | Lead or `Comment`/`Edit` access | Comment on certificates or remove comments |
| PATCH | `/api/certifications/access` | Project lead / owner | Configure default and per-member `view`/`comment`/`edit` access |
| GET | `/api/workspace/leads` | Project member | List selectable project leads and co-leads |
| POST | `/api/workspace/lead-messages` | Project member | Send an inbox message to an individual lead, multiple leads, or all leads |
| GET    | `/api/workspace/team` | Private | Active team members for the current project |
| GET    | `/api/workspace/tasks` | Private | Admins see all tasks; members see assigned tasks |
| POST   | `/api/workspace/tasks` | Project lead / owner | Create and assign a task               |
| PATCH  | `/api/workspace/tasks/:id` | Private | Update task; members may change status only |
| DELETE | `/api/workspace/tasks/:id` | Project lead / owner | Delete a task                          |
| GET    | `/api/workspace/milestones` | Private | List team milestones                  |
| POST/PATCH/DELETE | `/api/workspace/milestones` and `/api/workspace/milestones/:id` | Admin | Manage milestones |
| GET    | `/api/workspace/events` | Private | List calendar events (`?from=`, `?to=`) |
| POST/PATCH/DELETE | `/api/workspace/events` and `/api/workspace/events/:id` | Admin | Manage calendar events |
| GET    | `/api/workspace/activity` | Private | View recent team activity             |
| GET    | `/api/workspace/announcements` | Private | List team announcements            |
| POST/PATCH/DELETE | `/api/workspace/announcements` and `/api/workspace/announcements/:id` | Admin | Manage announcements |
| GET    | `/api/workspace/notifications` | Private | View the current user's inbox      |
| POST | `/api/workspace/messages` | Project leadership | Send a message to active members of the selected project |
| PATCH  | `/api/workspace/notifications/:id/read` | Private | Mark an owned notification as read |
| PATCH  | `/api/workspace/notifications/read-all` | Private | Mark all owned notifications as read |

## Access Model

- **Workspace owner:** the account matching `ADMIN_EMAIL` creates and separates projects, assigns or transfers project leads, and manages the workspace.
- **Project lead:** an ordinary registered member account with lead access for a specific project. Leads manage their project roster and workflows but cannot access other projects unless separately assigned.
- **Project leadership:** project leads and members designated as a co-lead, coordinator, manager, founder, owner, or mentor can send messages to the active members of the selected project. Leads receive inbox notices when project membership changes.
- **Project member:** may join multiple projects, with one primary designation and additional designations per project. Members see only the selected project's tasks, milestones, calendar, announcements, activity, notifications, and certifications; they can update their own task status, upload certificate Drive links, and message project leads directly.

Project-scoped requests carry the selected project ID in the `X-Project-Id` header. The first owner project is created lazily; existing unscoped workspace records are migrated to that project, while later registrations remain unassigned until a lead adds them.

## Project Structure

```
launchpad/
├── android/    # Native Kotlin + Jetpack Compose Android app (see android/README.md)
├── backend/    # Express API (config, controllers, middleware, models, routes, scripts, utils)
└── frontend/   # React app (api, context, components, pages)
```

## Roadmap

- [X] Phase 1: Backend foundation (auth, User model, admin APIs)
- [X] Phase 2: Frontend foundation (theme, landing page, auth page)
- [X] Phase 3: Dashboard and admin panel
- [X] Phase 4: Project team hierarchy and profile photo upload
- [X] Phase 5: Team workflows (tasks, milestones, calendar, announcements, activity, notifications)
- [X] Phase 6: Project-scoped Certifications vault (Google Drive link repository, comments, lead-managed View/Comment/Edit access)
- [X] Phase 7: Product polish (privacy consent, UTM attribution, theme toggle, mobile navigation, confirmations, FAQs, directional transitions, loading pillars, and responsive states)
- [ ] Production release verification: deploy the latest frontend/backend and smoke-test live OAuth, MongoDB Atlas, project roles, workflows, photos, and certifications

## Verification

Run the backend and frontend checks from the repository root:

```bash
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run test:e2e
npm --prefix frontend run lint
npm --prefix frontend run build
```

Install the Playwright browser once before running end-to-end tests:

```bash
cd frontend
npx playwright install chromium
```

## License

MIT
