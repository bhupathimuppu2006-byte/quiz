# MindSprint

MindSprint is a responsive quiz and learning app with a React/TypeScript client, an Express API, MongoDB persistence, and cookie-based authentication.

## Features

- Account registration, login, logout, and persistent HTTP-only JWT sessions.
- Bcrypt password hashing, Zod request validation, auth rate limiting, Helmet, and credentialed CORS.
- Eight quiz categories and three difficulty levels, with a seed script for 240 quiz questions.
- Ten-question timed quiz sessions. Correct answers remain on the server until submission; scoring is calculated by the API.
- Attempt history, detailed result review, profile editing, and database-derived dashboard metrics.
- Responsive layouts and reduced-motion support.

## Requirements

- Node.js 20 or newer and npm.
- A MongoDB Atlas cluster (or a local MongoDB instance).

## Setup

1. Install root scripts and application dependencies:

   ```sh
   npm install
   npm --prefix backend install
   npm --prefix frontend install
   ```

2. Copy `backend/.env.example` to `backend/.env`. The API will not start until both `MONGODB_URI` and `JWT_SECRET` are set. Use your own MongoDB connection string and replace `JWT_SECRET` with a random value of at least 32 characters. Do not commit `.env`.

   For Atlas, create a database user with a newly rotated password, allow the development machine's IP in Network Access, and use a URI with the database name `mindsprint_db`. URL-encode special characters in the username or password.

3. Optionally copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` if the API is not at `http://localhost:5000/api`.

4. Seed quiz data and start both servers:

   ```sh
   npm run seed
   npm run dev
   ```

   The frontend is served at `http://localhost:5173` (or `http://127.0.0.1:5173` for local development); the API listens at `http://localhost:5000`. Both local frontend origins are allowed in development.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the frontend and backend in development mode |
| `npm run build` | Type-check and build both applications |
| `npm run lint` | Run TypeScript checks and frontend lint |
| `npm test` | Run backend authentication API tests |
| `npm run seed` | Upsert the 24 category/difficulty quizzes (240 questions total) |

The seed command is safe to run again: it updates the category/difficulty quiz records instead of duplicating them.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/quizzes`, `GET /api/quizzes/categories`
- `GET /api/quizzes/:id/questions`, `POST /api/quizzes/:id/submit`
- `GET /api/results/my-results`, `GET /api/results/:id`
- `GET /api/users/profile`, `PUT /api/users/profile`, `GET /api/users/dashboard-stats`
- `GET /api/health`

Authentication cookies are HTTP-only and use `Secure` in production. Set `NODE_ENV=production` behind HTTPS before deployment. In production, `FRONTEND_URL` must exactly match the deployed frontend origin.

The current deployment uses the Vercel frontend at `https://quiz-topaz-rho-61.vercel.app` and the Render API at `https://quiz-2jsa.onrender.com/api`. The production Vite build reads `VITE_API_URL` from `frontend/.env.production`. Vercel rewrites client routes to the SPA entry point so direct links and refreshes work. On Render, set `NODE_ENV=production`, `FRONTEND_URL=https://quiz-topaz-rho-61.vercel.app`, `MONGODB_URI`, and a strong `JWT_SECRET`. Production session cookies use `SameSite=None; Secure` because the frontend and API are on different hosts.

## Security note

Never put MongoDB credentials, JWT secrets, or real `.env` files in source control or screenshots. If a database URI or password is shared accidentally, rotate the Atlas database password before using the cluster again.
