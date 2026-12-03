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
cp .env.example .env      # set MONGO_URI, JWT_SECRET, GOOGLE_CLIENT_ID, ADMIN_EMAIL
npm run dev               # http://localhost:5000
npm test                  # runs auth and workflow tests
```

The first Google sign-in from the configured `ADMIN_EMAIL` creates the lead administrator. Other Google accounts create member accounts. To also enable password-based admin login, set `ADMIN_NAME` and `ADMIN_PASSWORD` and run `npm run seed:admin`.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # set VITE_GOOGLE_CLIENT_ID to the same OAuth client ID
npm run dev               # http://localhost:5173
```

Create a Google OAuth 2.0 Web application client in Google Cloud Console. Add your local and production app origins to **Authorized JavaScript origins**. Use that same client ID for backend `GOOGLE_CLIENT_ID` and frontend `VITE_GOOGLE_CLIENT_ID`; keep the owner’s Google email in backend `ADMIN_EMAIL`. Restart both servers after changing environment files.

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
