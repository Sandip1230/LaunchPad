# 🚀 LaunchPad

All-in-one collaboration hub for hackathon teams, with role-based access, shared planning, tasks, and team updates.

## Features

- **Authentication and authorization**: email/password and Google sign-in, JWT-based sessions
- **Role-based designations**: admins assign team roles (Lead, Senior UI Developer, ML Expert, ...) from a dropdown
- **Team roster**: new member accounts appear automatically in the admin roster
- **Task board**: admins assign work and due dates; members update the status of their own tasks
- **Project milestones**: shared checkpoints with dates and progress tracking
- **Project team hierarchy**: active members arranged by project post, with Google profile photos when available
- **Team calendar**: events, task deadlines, and milestones in a month view
- **Announcements and notifications**: admins publish team updates; members receive an inbox notification
- **Activity feed**: a shared timeline of task, milestone, event, and announcement changes
- **Daily role-based quotes**: each teammate and the lead see a role-specific quote that rotates at local midnight

## Tech Stack

| Layer    | Technology                                                       |
| -------- | ---------------------------------------------------------------- |
| Frontend | React, Vite, Tailwind CSS v4, React Router, Framer Motion, Axios |
| Backend  | Node.js, Express                                                 |
| Database | MongoDB with Mongoose                                            |
| Auth     | Google OAuth 2.0, JWT, bcryptjs                                  |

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
cp .env.example .env      # set MONGO_URI, JWT_SECRET, ADMIN_EMAIL; leave GOOGLE_CLIENT_ID blank for now
npm run dev               # http://localhost:5000
npm test                  # runs auth and workflow tests
```

The first Google sign-in from the configured `ADMIN_EMAIL` creates the lead administrator. Other Google accounts create member accounts. To also enable password-based admin login, set `ADMIN_NAME` and `ADMIN_PASSWORD` and run `npm run seed:admin`.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # set VITE_API_URL; leave VITE_GOOGLE_CLIENT_ID blank for now
npm run dev               # http://localhost:5173
```

Create a Google OAuth 2.0 Web application client in Google Cloud Console when ready. Add your local and production app origins to **Authorized JavaScript origins**. Use that same client ID for backend `GOOGLE_CLIENT_ID` and frontend `VITE_GOOGLE_CLIENT_ID`; keep the owner’s Google email in backend `ADMIN_EMAIL`. Restart both services after changing environment values.

## Deploying with Vercel and Render

The frontend is a Vite single-page app for Vercel. The Express API is configured as a Render Blueprint in `render.yaml`. MongoDB must be hosted separately (for example, on MongoDB Atlas); do not use a local `localhost` database URL for deployment.

### Render: deploy the API

1. Create a MongoDB Atlas database and copy its connection URI. Allow connections from Render using the outbound IP ranges shown for your Render service; avoid opening database access to all IPs.
2. In Render, create a **Blueprint** from this repository and use `render.yaml`. The service root is `backend`; the build command is `npm ci`, the start command is `npm start`, and the health check is `/api/health`.
3. Enter the Atlas URI for `MONGO_URI` and the lead’s Google account for `ADMIN_EMAIL`. Render generates `JWT_SECRET` for you. After the service deploys, copy its public URL, such as `https://launchpad-api.onrender.com`.
4. Leave `GOOGLE_CLIENT_ID` unset until the Google OAuth client is created. `CLIENT_URL` can also be added after Vercel provides the production site URL.

### Vercel: deploy the frontend

1. Import the same repository into Vercel and set **Root Directory** to `frontend`. Use the Vite framework preset, build command `npm run build`, and output directory `dist`. `frontend/vercel.json` provides the SPA route fallback.
2. Add the environment variable `VITE_API_URL` with the Render API URL plus `/api`, for example `https://launchpad-api.onrender.com/api`. Do not add `VITE_GOOGLE_CLIENT_ID` until the OAuth client is ready.
3. Deploy, copy the production Vercel origin (for example, `https://launchpad-team.vercel.app`), then set that exact origin as `CLIENT_URL` in the Render service and redeploy/restart the API.

Email/password member registration can be used before Google OAuth is configured. To create the lead account before then, set `ADMIN_NAME` and a strong, unique `ADMIN_PASSWORD` in Render and run `npm run seed:admin` from the service shell. Once Google OAuth is ready, use the same Web client ID in Render’s `GOOGLE_CLIENT_ID` and Vercel’s `VITE_GOOGLE_CLIENT_ID`; add the Vercel production origin to Google’s **Authorized JavaScript origins**. No redirect URI is required for the popup flow.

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
| `ADMIN_NAME`, `ADMIN_PASSWORD` | Optional password-based admin seed |

### Frontend (`frontend/.env`)

| Variable         | Description                                          |
| ---------------- | ---------------------------------------------------- |
| `VITE_API_URL` | API base URL (default `http://localhost:5000/api`) |
| `VITE_GOOGLE_CLIENT_ID` | Same Google OAuth 2.0 Web client ID as the backend |

## API Reference

| Method | Endpoint                  | Access  | Description                           |
| ------ | ------------------------- | ------- | ------------------------------------- |
| POST   | `/api/auth/register`    | Public  | Register a member                     |
| POST   | `/api/auth/login`       | Public  | Member login                          |
| POST   | `/api/auth/admin/login` | Public  | Admin login                           |
| POST   | `/api/auth/google` | Public | Verify Google sign-in and create or authenticate an account |
| GET    | `/api/auth/me`          | Private | Current user                          |
| GET    | `/api/users`            | Admin   | List users (`?post=`, `?search=`) |
| GET    | `/api/users/posts`      | Admin   | Assignable posts                      |
| PATCH  | `/api/users/:id/post`   | Admin   | Assign a post                         |
| PATCH  | `/api/users/:id/status` | Admin   | Activate or deactivate                |
| DELETE | `/api/users/:id`        | Admin   | Delete a user                         |
| GET    | `/api/workspace/team` | Private | Active team members for the current project |
| GET    | `/api/workspace/tasks` | Private | Admins see all tasks; members see assigned tasks |
| POST   | `/api/workspace/tasks` | Admin   | Create and assign a task               |
| PATCH  | `/api/workspace/tasks/:id` | Private | Update task; members may change status only |
| DELETE | `/api/workspace/tasks/:id` | Admin | Delete a task                          |
| GET    | `/api/workspace/milestones` | Private | List team milestones                  |
| POST/PATCH/DELETE | `/api/workspace/milestones` and `/api/workspace/milestones/:id` | Admin | Manage milestones |
| GET    | `/api/workspace/events` | Private | List calendar events (`?from=`, `?to=`) |
| POST/PATCH/DELETE | `/api/workspace/events` and `/api/workspace/events/:id` | Admin | Manage calendar events |
| GET    | `/api/workspace/activity` | Private | View recent team activity             |
| GET    | `/api/workspace/announcements` | Private | List team announcements            |
| POST/PATCH/DELETE | `/api/workspace/announcements` and `/api/workspace/announcements/:id` | Admin | Manage announcements |
| GET    | `/api/workspace/notifications` | Private | View the current user's inbox      |
| PATCH  | `/api/workspace/notifications/:id/read` | Private | Mark an owned notification as read |
| PATCH  | `/api/workspace/notifications/read-all` | Private | Mark all owned notifications as read |

## Access Model

- **Member:** registers with email/password or Google, views the dashboard and current project team, uses the shared calendar, reads announcements and activity, manages assigned task status, and manages their own notifications.
- **Lead (admin):** the account matching `ADMIN_EMAIL` is granted admin access on Google sign-in. Manages member designations, tasks, milestones, calendar events, and announcements.

## Project Structure

```
launchpad/
├── backend/    # Express API (config, controllers, middleware, models, routes, scripts, utils)
└── frontend/   # React app (api, context, components, pages)
```

## Roadmap

- [X] Phase 1: Backend foundation (auth, User model, admin APIs)
- [X] Phase 2: Frontend foundation (theme, landing page, auth page)
- [X] Phase 3: Dashboard and admin panel
- [ ] Phase 4: Team Pillars with photo upload (not available yet)
- [X] Phase 5: Team workflows (tasks, milestones, calendar, announcements, activity, notifications)
- [ ] Phase 6: LMS (courses, progress, certificates; not available yet)
- [ ] Phase 7: Polish and deployment

## License

MIT
