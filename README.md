# 🚀 LaunchPad

All-in-one collaboration hub for hackathon teams, with role-based access, an integrated LMS, and activity tracking.

## Features

- **Authentication and authorization**: separate member and admin login, JWT-based sessions
- **Role-based posts**: admins assign designations (Lead, Senior UI Developer, ML Expert, ...) from a dropdown
- **Team Pillars** *(planned)*: 3D pillars showing each member's photo, name and post
- **Integrated LMS** *(planned)*: courses, progress tracking and certificates
- **Activity tracking** *(planned)*: current project per member, announcements, admin-assigned task board

## Tech Stack

| Layer    | Technology                                                       |
| -------- | ---------------------------------------------------------------- |
| Frontend | React, Vite, Tailwind CSS v4, React Router, Framer Motion, Axios |
| Backend  | Node.js, Express                                                 |
| Database | MongoDB with Mongoose                                            |
| Auth     | JWT, bcryptjs                                                    |

**Theme:** royal blue-grey metallic with gold accents.

## Getting Started

### Prerequisites

- Node.js 18+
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
cp .env.example .env      # then edit the values
npm run seed:admin        # creates the first admin account
npm run dev               # http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

## Environment Variables

### Backend (`backend/.env`)

| Variable                                            | Description                      |
| --------------------------------------------------- | -------------------------------- |
| `PORT`                                            | API port (default 5000)          |
| `MONGO_URI`                                       | MongoDB connection string        |
| `JWT_SECRET`                                      | Secret used to sign tokens       |
| `JWT_EXPIRES_IN`                                  | Token lifetime (e.g. `7d`)     |
| `CLIENT_URL`                                      | Allowed frontend origin for CORS |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used by the seed script          |

### Frontend (`frontend/.env`)

| Variable         | Description                                          |
| ---------------- | ---------------------------------------------------- |
| `VITE_API_URL` | API base URL (default `http://localhost:5000/api`) |

## API Reference

| Method | Endpoint                  | Access  | Description                           |
| ------ | ------------------------- | ------- | ------------------------------------- |
| POST   | `/api/auth/register`    | Public  | Register a member                     |
| POST   | `/api/auth/login`       | Public  | Member login                          |
| POST   | `/api/auth/admin/login` | Public  | Admin login                           |
| GET    | `/api/auth/me`          | Private | Current user                          |
| GET    | `/api/users`            | Admin   | List users (`?post=`, `?search=`) |
| GET    | `/api/users/posts`      | Admin   | Assignable posts                      |
| PATCH  | `/api/users/:id/post`   | Admin   | Assign a post                         |
| PATCH  | `/api/users/:id/status` | Admin   | Activate or deactivate                |
| DELETE | `/api/users/:id`        | Admin   | Delete a user                         |

## Access Model

- **Member:** self-registers, views dashboard, pillars, LMS and assigned tasks.
- **Admin:** created only via the seed script. Assigns posts, posts announcements, assigns tasks, manages courses.

## Project Structure

```
launchpad/
├── backend/    # Express API (config, controllers, middleware, models, routes, scripts, utils)
└── frontend/   # React app (api, context, components, pages)
```

## Roadmap

- [X] Phase 1: Backend foundation (auth, User model, admin APIs)
- [X] Phase 2: Frontend foundation (theme, landing page, auth page)
- [ ] Phase 3: Dashboard and admin panel
- [ ] Phase 4: Team Pillars with photo upload
- [ ] Phase 5: Activity tracking (current project, announcements, task board)
- [ ] Phase 6: LMS (courses, progress, certificates)
- [ ] Phase 7: Polish and deployment

## License

MIT
