<div align="center">

# Ishzone

**Skill-verified job portal for the Uzbekistan tech market**

Candidates prove their level in a proctored, server-scored assessment. Employers hire from verified talent.

[![CI](https://github.com/SunnatbekYusupovTech/ishbor/actions/workflows/ci.yml/badge.svg)](https://github.com/SunnatbekYusupovTech/ishbor/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?logo=socketdotio&logoColor=white)

</div>

---

## Overview

Ishzone replaces self-reported CVs with verified skill. A job seeker picks a **direction** (frontend, backend, fullstack or mobile), selects the technologies they know, and takes a timed, proctored test. The answer key never leaves the server, options are shuffled per session, and a Socket.io heartbeat watchdog terminates sessions that break the rules. The result is a **verification tier** shown on the candidate's public profile and used by employers when reviewing applicants.

The repository is an **npm-workspaces monorepo** containing a TypeScript Express API and a Next.js 15 web app.

## Key features

### For candidates
- Direction → technology catalog (`backend/src/config/catalog.ts`), 5 hardest questions served per selected technology
- Seven-level verification tier based on how many technologies were passed (≥ 80% each): `none → junior → strong-junior → middle → strong-middle → senior → strong-senior`
- Public profile at `/u/[handle]` with portfolio items and reviews
- Leaderboard, job applications and application tracking

### For employers
- Post vacancies (salary in UZS / USD / RUB / EUR); seekers can also publish resume listings
- Review applicants and accept / reject them
- Direct messaging with candidates; job reporting for moderation

### Assessment engine & anti-cheat
- Server-side scoring with difficulty weights; answer key never sent to the client
- Per-session option shuffling, single active session per user (unique partial index)
- Tab-switch and violation limits, heartbeat timeout, attempt cool-down (multiplied after a low score)
- Client lockdown hooks: fullscreen, visibility tracking, heartbeat (`useExamLockdown`, `useAntiCheat`, `useHeartbeat`)

### AI question pipeline
- Question generation in **EN / RU / UZ** with Groq (`llama-3.3-70b-versatile`)
- Automatic pool refill when a technology runs low; cron-driven generator that posts to a secret-protected webhook

### Platform
- Real-time chat over a dedicated Socket.io namespace (`/chat`) with read receipts and unread counters
- Admin panel: users, jobs, sessions, questions, violations and platform stats
- Auth: email/password, Google OAuth, email verification, password reset; JWT access + refresh tokens in **httpOnly cookies**
- Image uploads to Cloudinary with scheduled orphan cleanup
- Trilingual UI (uz default, ru, en) via `next-intl`, light/dark theme

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Radix UI, next-intl, next-themes, react-hook-form, socket.io-client |
| Backend | Node.js ≥ 20, Express 4, TypeScript, Mongoose 8, Socket.io 4, Zod, Helmet, express-rate-limit |
| Auth & security | JWT (access 15 min + refresh), bcrypt, Google OAuth, input sanitisation, per-IP account limits, webhook secret verification |
| Integrations | Groq LLM, Cloudinary, Gmail SMTP (Nodemailer), node-cron |
| Testing | Vitest, Supertest, mongodb-memory-server, v8 coverage |
| Delivery | GitHub Actions CI, Docker (multi-stage, non-root), docker-compose, Railway / Vercel |

## Architecture

```
ishbor/
├── backend/                 # Express + Socket.io API (TypeScript)
│   └── src/
│       ├── config/          # env, db, direction/technology catalog
│       ├── controllers/     # auth, test, jobs, users, chat, admin, uploads
│       ├── middleware/      # authenticate, requireAdmin, rateLimiter, sanitize, validate
│       ├── models/          # 13 Mongoose models (User, Job, Question, Session, Application, …)
│       ├── routes/          # REST routes mounted under /api
│       ├── services/        # scoring, Groq generator, auto-refill, image storage
│       ├── sockets/         # anti-cheat watchdog, chat namespace
│       └── validation/      # Zod schemas
├── frontend/                # Next.js 15 web app
│   └── src/
│       ├── app/[locale]/    # localised routes (jobs, test, messages, admin, u/[handle], …)
│       ├── components/      # chat, dashboard, profile, ui
│       ├── hooks/           # exam lockdown, anti-cheat, heartbeat, chat unread
│       └── lib/             # REST client, socket clients
├── docs/                    # team task specs
├── docker-compose.yml       # mongo:7 + backend + frontend
└── .github/                 # CI, CODEOWNERS, PR template
```

The frontend talks to the API over REST (`NEXT_PUBLIC_API_URL` + `/api`) and Socket.io. REST and sockets share one HTTP server; socket connections are authenticated from the auth cookie.

## Getting started

**Prerequisites:** Node.js 20+, MongoDB (local or Atlas).

```bash
git clone https://github.com/SunnatbekYusupovTech/ishbor.git
cd ishbor
npm install

cp backend/.env.example backend/.env                  # set MONGO_URI and JWT_SECRET at minimum
cp frontend/.env.local.example frontend/.env.local    # set NEXT_PUBLIC_API_URL

npm run seed -w backend     # seed question bank
npm run dev                 # backend :5000 + frontend :3000
```

Or run everything in containers:

```bash
docker compose up --build
```

### Environment variables

| Scope | Variables |
|---|---|
| Required | `MONGO_URI`, `JWT_SECRET` |
| Server | `PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, `FRONTEND_URL`, `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_TTL_DAYS`, `COOKIE_SAMESITE`, `COOKIE_SECURE` |
| Test engine | `TEST_DURATION_MINUTES`, `HEARTBEAT_TIMEOUT_MS`, `MAX_TAB_SWITCHES`, `MAX_VIOLATIONS`, `TEST_ATTEMPT_COOLDOWN_MINUTES`, `TEST_LOW_SCORE_THRESHOLD`, `TEST_LOW_SCORE_COOLDOWN_MULTIPLIER`, `MAX_ACCOUNTS_PER_IP` |
| AI questions | `GROQ_API_KEY`, `QUESTION_IMPORT_SECRET`, `WEBHOOK_URL`, `AUTO_REFILL_THRESHOLD`, `AUTO_REFILL_COOLDOWN_MINUTES`, `GENERATE_*` |
| Integrations | `CLOUDINARY_*`, `SMTP_USER`, `SMTP_APP_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` |
| Frontend | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID` |

## API overview

All endpoints are served under `/api` behind a global rate limiter.

| Group | Endpoints |
|---|---|
| `/auth` | register, login, Google OAuth, refresh, logout / logout-all, verify-email, forgot / reset password, `GET·PATCH·DELETE /me` |
| `/test` | `GET /catalog`, start, submit, auto-complete, tab-switch, violation, `GET /session/:id` |
| `/jobs` | list, detail, create, apply, applicants, report |
| `/applications` | my applications, accept / reject |
| `/users` | leaderboard, portfolio CRUD, public profile, reviews |
| `/chat` | conversations, messages, mark as read |
| `/uploads` | image upload |
| `/admin` | stats, violations, user and job moderation |
| `/webhooks` | `POST /questions` (protected by `x-webhook-secret`) |

Socket events: `heartbeat`, `tab-switch`, `violation`, `session:terminated` (default namespace) and `chat:*` (namespace `/chat`).

## Quality

```bash
npm run lint                     # ESLint (frontend)
npm run typecheck -w backend     # tsc --noEmit
npm run test -w backend          # Vitest unit + integration tests
npm run test:coverage -w backend
```

CI (GitHub Actions) runs lint, type-checks, tests and builds on every push and pull request.

## Author

**Sunnatbek Yusupov** — [LinkedIn](https://www.linkedin.com/in/sunnatbee/) · [sunnatbekyusupov.uz](https://sunnatbekyusupov.uz) · [GitHub](https://github.com/SunnatbekYusupovTech)
