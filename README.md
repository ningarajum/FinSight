# FinSight

Smart financial analytics and management platform for small businesses — MERN stack
(MongoDB, Express, React 19 + Vite, Node).

- **`client/`** — React + Vite single-page app (`recharts`, `react-router`, `lucide-react`)
- **`server/`** — Express REST API (`/api/*`), JWT auth, Mongoose models, CSV/PDF exports

## Features

| Area | Highlights |
| --- | --- |
| Auth | Register, login, JWT sessions, password change, one-click demo account |
| Transactions | CRUD, filters, CSV export |
| Budgets | Monthly budgets per category with progress tracking |
| Analytics | Overview, cash-flow forecast, what-if scenario simulator |
| Reports | Period summaries, CSV and PDF exports |
| Recurring | Recurring transactions with due-date processing |
| Goals & Team | Savings goals, team members and roles |
| Business | Business profile and settings, notifications, activity log |

## Local development

Prerequisites: Node.js 18+ and a MongoDB instance (local or Atlas).

```bash
# 1. API
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env -> MONGO_URI, JWT_SECRET
npm run dev                 # http://localhost:5001

# 2. Web app (second terminal)
cd client
npm install
npm run dev                 # http://localhost:5174
```

The API seeds a demo account on first start:

| Email | Password |
| --- | --- |
| `demo@finsight.app` | `demo1234` |

Other useful commands (run inside `server/` or `client/`):

```bash
npm test      # server only: node --test
npm run lint  # client only
npm run build # client only: production bundle in dist/
```

## Environment variables

**`server/.env`**

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | no | HTTP port, defaults to `5001`. Injected by most hosts. |
| `MONGO_URI` | yes | MongoDB connection string. |
| `JWT_SECRET` | yes | Long random string used to sign JWTs. |
| `CORS_ORIGIN` | prod | Comma separated allowed browser origins. Empty = allow all (local dev). |

**`client/.env` / `.env.local`**

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE` | no | API base URL including `/api`. Defaults to `http://localhost:5001/api`. |

Never commit real `.env` files — they are gitignored. `.env.example` files document the keys.

## Deployment

The repo ships with hosting configs: `render.yaml` (API), `client/vercel.json` (Vercel) and
`netlify.toml` (Netlify). Deploy in this order — the API first, so the web app can point at it.

### 1. Database — MongoDB Atlas

1. Create a free M0 cluster at <https://www.mongodb.com/cloud/atlas>.
2. Add a database user and allow network access (`0.0.0.0/0` for hosts with dynamic IPs).
3. Copy the connection string and append the database name, e.g.
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/finsight_db?retryWrites=true&w=majority`.

### 2. API — Render

**Blueprint (recommended)**

1. Render Dashboard → **New → Blueprint** → select this GitHub repo (it reads `render.yaml`).
2. Fill in `MONGO_URI` and `CORS_ORIGIN` when prompted (`JWT_SECRET` is generated automatically).
   For the first pass you can leave `CORS_ORIGIN` empty and tighten it after step 3.
3. Note the service URL, e.g. `https://finsight-api.onrender.com`.

**Manual alternative**

- New → Web Service → repo root directory `server`
- Build: `npm install` · Start: `npm start` · Health check: `/api/health`
- Add the same env vars as above.

Verify: `https://<api-host>/api/health` → `{"success":true,...,"mongoConnected":true}`.

> Free Render instances sleep after inactivity; the first request after idling takes ~30–60 s.

### 3. Web app — Vercel

1. Vercel → **Add New → Project** → import this repo.
2. Set **Root Directory** to `client` (framework auto-detects Vite via `client/vercel.json`).
3. Add environment variable `VITE_API_BASE = https://<api-host>/api` for **Production**
   (and Preview if you want preview builds to work).
4. Deploy. The live link looks like `https://finsight.vercel.app`.

Netlify is a drop-in alternative: import the repo, `netlify.toml` sets base `client`,
publish `dist` and the SPA redirect.

### 4. Lock down CORS (do this last)

In Render → Environment, set:

```
CORS_ORIGIN=https://finsight.vercel.app
```

Add every real frontend origin (comma separated) and redeploy the API.

### Post-deploy checklist

- [ ] `GET /api/health` returns `mongoConnected: true`
- [ ] Demo login works on the deployed site (`demo@finsight.app` / `demo1234`)
- [ ] Register → login → add transaction → refresh (JWT + DB persistence)
- [ ] CSV/PDF export downloads a file
- [ ] Browser console shows no CORS errors
- [ ] `CORS_ORIGIN` restricted to production origins
- [ ] `JWT_SECRET` is a random value, not the placeholder

## Project structure

```
finsight/
├── client/                  React + Vite SPA
│   ├── src/pages/           Route screens (Overview, Transactions, Budgets, ...)
│   ├── src/components/      Shared UI (layout, charts, 3D hero)
│   ├── src/services/api.js  All API calls (uses VITE_API_BASE)
│   └── vercel.json          SPA build + rewrite config
├── server/                  Express API
│   ├── models/              Mongoose schemas
│   ├── routes/              REST endpoints under /api
│   ├── middleware/          JWT auth guard
│   ├── utils/               Analytics engine, seed data, helpers
│   ├── tests/               node --test suites
│   └── server.js            App bootstrap (CORS, Mongo connect, listen)
├── netlify.toml             Netlify build config
└── render.yaml              Render Blueprint for the API
```
