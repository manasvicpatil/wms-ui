# Gridhouse — Warehouse Management System

A small warehouse management application: a 5×5 floor (A1 transfer point + 24
storage locations), pallet load/unload by technicians, location holds (yellow)
for bays that are temporarily unusable, a read-only auditor dashboard with
7-day occupancy history and filterable inventory / movement log with CSV export,
shuttle status, self-service profiles, and admin user management.

| | |
| --- | --- |
| UI repository (this repo) | https://github.com/manasvicpatil/wms-ui |
| API repository | https://github.com/manasvicpatil/wms-api — setup: [API README](https://github.com/manasvicpatil/wms-api/blob/50dc92e45d80968b1d5f57174f5a5814137d2a32/README.md) |
| Hosted UI / login | [https://wms-ui-eight.vercel.app/login](https://wms-ui-eight.vercel.app/login) |
| Hosted API | [https://wms-api-tn94.onrender.com](https://wms-api-tn94.onrender.com) (health: [`/health/`](https://wms-api-tn94.onrender.com/health/)) |
| Design | [DESIGN.md](./DESIGN.md) |
| AI usage | [AI_USAGE.md](./AI_USAGE.md) |

**Stack:** React 19 + TypeScript + Vite, Material UI (custom frosted-glass theme), custom CSS pill chart, React Router, Geist font (bundled via Fontsource, no external font requests) ·
Django 5.1 + Django REST Framework · SQLite (local) / PostgreSQL (hosted) ·
Playwright (Chromium).

**Demo usernames:** `demo_admin`, `demo_auditor`, `demo_technician`. Hosted
passwords are submitted separately and are not stored anywhere in either repo.

## UI design

Neutral black / white / gray palette with a single indigo accent and frosted-glass surfaces
(`src/theme.ts`, `src/index.css`). Green and red are reserved for free and occupied locations, as the
brief requires, and every tile also shows a text label and a symbol so state never depends on colour
alone. Logo and favicon are an original SVG mark (a 2×2 slice of the floor grid; the accent tile is the
transfer point). Layout is responsive from 360 px phones (hamburger menu) to wide desktops (content up to
1600 px wide).

## Runtimes

- Node.js **20.19+ or 22.x** (developed on 22). npm 10+.
- Python **3.11 – 3.13** for the API (developed on 3.13).

## Run locally

### 1. API

See the [API README](https://github.com/manasvicpatil/wms-api/blob/50dc92e45d80968b1d5f57174f5a5814137d2a32/README.md). In short:

```bash
cd wms-api
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export SQLITE_PATH=$PWD/local.sqlite3
export EVAL_ADMIN_USERNAME=demo_admin EVAL_ADMIN_PASSWORD=<your-value>
export EVAL_AUDITOR_USERNAME=demo_auditor EVAL_AUDITOR_PASSWORD=<your-value>
export EVAL_TECHNICIAN_USERNAME=demo_technician EVAL_TECHNICIAN_PASSWORD=<your-value>
export CORS_ALLOWED_ORIGINS=http://127.0.0.1:5173,http://localhost:5173
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

### 2. UI

```bash
cd wms-ui
npm install
export VITE_API_BASE_URL=http://127.0.0.1:8000   # or API_BASE_URL / REACT_APP_API_BASE_URL
HOST=127.0.0.1 PORT=5173 npm start
```

Open http://127.0.0.1:5173 and sign in with one of the demo accounts.

### UI environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, `API_BASE_URL` | app (first non-empty wins, read when Vite starts/builds) | API origin. Default `http://127.0.0.1:8000`. |
| `HOST`, `PORT` | `npm start` (Vite dev server) | Bind address and port. Defaults `127.0.0.1`, `5173`. |
| `UI_BASE_URL` / `BASE_URL` | Playwright | UI under test. |
| `API_BASE_URL` | Playwright | API used for test setup, cleanup and backend assertions. |
| `EVAL_*_USERNAME`, `EVAL_*_PASSWORD` | Playwright | Demo credentials (same values given to `seed_demo`). |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Playwright | JSON report path (default `test-results/playwright-results.json`). |

`.env.example` lists them with placeholders.

## Tests

### Playwright end-to-end (this repo)

Both servers must already be running (the config has **no** `webServer`; the
evaluator starts them). Then:

```bash
npx playwright install chromium     # once
npm test                            # = playwright test, Chromium, 1 worker
```

Reporter: `list` + full `json` (respects `PLAYWRIGHT_JSON_OUTPUT_FILE`). The
suite exits non-zero on any failure and needs no input.

**What it covers (18 tests, `e2e/`)**

| Spec | Scenarios |
| --- | --- |
| `auth-and-roles` | wrong password; per-role navigation and Load button; auditor blocked from `/users` in UI **and** from load/users in the API (state unchanged); technician blocked from dashboard (UI + API); unauthenticated API → 401, `/health/` public |
| `warehouse-operations` | 25 cells, legend, A1 marked transfer, cell counts equal API summary, text labels besides colour; pallet details on select (auditor has no Unload); full load-through-dialog → toast, cell turns occupied, server state + attribution checked → unload with confirmation → cell free, shuttle last task updated; client validation (bad barcode / qty 0 / no location) and server-side duplicate pallet rejection with no state change; **stale unload** refused after another session swapped the pallet; **cross-session update visible within 5 s**; phone viewport: whole grid fits the screen width, selecting a cell scrolls its details into view, Load dialog is usable |
| `warehouse-operations` (holds) | reason required; held tile turns yellow with reason shown; held location missing from Load destinations; API load → 409 `location_on_hold`; auditor cannot release (403); release returns it to free |
| `dashboard-shuttle-users` | dashboard counts (incl. on hold) equal live state, 7 history rows, today's row is live, week pager (previous / next) works; movement log filtered by pallet search, type and an empty past date range, inventory search; own profile name + picture upload saved and shown in the header, wrong current password rejected; shuttle page shows DB values; admin creates technician (weak password rejected first), new user signs in elsewhere, admin removes access → open session is kicked to login and login returns 401 |

**Data preparation and repeatability.** Tests never rely on fixed pallet
positions. They look up free locations through the API, create pallets with
unique `E2E-…` numbers, and an `afterAll` unloads any `E2E-` pallets, so the
seeded stock is left as it was and the suite can be re-run against the same
database. Users created by tests get unique names (they stay, deactivated).

**Recorded result** (2026-11-29, Chromium headless shell 159, local SQLite):
**18 passed, 0 failed, 0 skipped, 0 flaky** — ran repeatedly against the same database, including
after the UI redesign. The JSON report of the final run is committed at
[`docs/test-results/playwright-results.json`](./docs/test-results/playwright-results.json).
During development the suite caught one real bug (a cleared server error masked
client-side validation in the Load dialog); it is fixed.

### API unit/integration tests (API repo)

`python manage.py test` — 34 tests, all passing.

## Deploying (free tier, no payment card)

- **API:** Render free web service + Neon free Postgres — see the API README and `render.yaml`.
- **UI:** any static host. `vercel.json` (Vercel) and `public/_redirects` (Netlify) add the SPA
  fallback. Build with `VITE_API_BASE_URL=https://<api-host> npm run build`; output is `dist/`.

## Known limitations

- Free Render web services sleep when idle; the first request after a pause can take up to a minute.
- Live updates use 3-second polling (not WebSockets); while the browser tab is hidden polling pauses
  and resumes immediately on return.
- Session tokens are kept in `localStorage` (simple, works cross-origin; exposed to XSS if the UI ever
  had an injection bug). Tokens expire after 12 h idle and are revoked on logout, password reset,
  role change and access removal.
- Admin accounts cannot be created or edited from the UI (by design; see DESIGN.md).
- The hosted demo is a single small shared database: anyone with demo credentials changes the same stock.
