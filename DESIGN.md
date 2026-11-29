# Design

## 1. Interpretation of the brief

- The floor is fixed: columns A–E × rows 1–5. **A1 is only a transfer point**:
  it never holds stock, is never counted in capacity (capacity = 24), and a
  pallet passes through it instantly.
- **Load** = palletize at A1 and move to a chosen free storage location in one
  atomic operation. **Unload** = move the pallet from its storage location to
  A1, at which point it leaves stock. There is no separate "clear A1" step.
- A storage location holds at most one pallet. A storage location can also be
  put **on hold** (shown in yellow) when it is temporarily unusable. Operations complete immediately;
  there is no queue, animation or hardware model.
- Every logged-in role can see the map, pallet details and shuttle status.
  Technicians and admins can change stock. Auditors are strictly read-only.
  Auditors and admins see the dashboard. Only admins manage users.

## 2. Architecture

```
React SPA (Vite, MUI)  ──HTTPS, JSON, Bearer token──▶  Django REST Framework  ──▶  SQLite (local) / Postgres (hosted)
   polling every 3 s                                   services.py holds all stock rules
```

Two repositories: `wms-ui` (SPA + Playwright + docs) and `wms-api` (Django).

### API structure

- `accounts/` — custom `User` (one `role` field), `AuthToken` model, token
  authentication with idle expiry, role permission classes, user admin views.
- `warehouse/models.py` — `Location`, `Pallet`, `Movement`, `Shuttle`.
- `warehouse/services.py` — `load_pallet`, `unload_pallet`, `daily_history`.
  Views only validate input and translate `OperationError` into HTTP; all
  business rules live here so they cannot be bypassed by another endpoint.
- `warehouse/management/commands/` — `seed_demo` (idempotent), `reset_demo` (guarded, destructive).

### Data model

```
User (username, role: admin|auditor|technician, is_active)
  └─< AuthToken (key, created, last_used)          many sessions per user

Location (code A1..E5, row, column, kind: transfer|storage)   25 rows, created by a migration
  └─< Pallet (pallet_number, barcode, product_name, quantity,
              status: in_stock|unloaded, location FK nullable, last_location_code,
              loaded_at/by, unloaded_at/by)
        └─< Movement (kind: load|unload, location_code, performed_by, performed_at)   append-only log

  └─< LocationHold (reason, placed_by/at, released_by/at)   active = released_at IS NULL

Shuttle (identifier, status, battery_percent, current_location_code, last_task, last_task_at)

User also stores first/last name, email and a small profile picture (data URL, ≤150 KB, resized to
128 px in the browser) so it survives hosts with ephemeral disks.
```

Database constraints (partial unique indexes, work on SQLite and Postgres):

- `one_pallet_per_location`: unique `location` where `status = in_stock`.
- Unique `pallet_number` and unique `barcode` among `in_stock` pallets.
- `in_stock ⇔ location IS NOT NULL`; `quantity ≥ 1`; `battery ≤ 100`.
- `one_active_hold_per_location`: unique `location` where `released_at IS NULL`.

Unloaded pallets are **kept** (status `unloaded`, `location = NULL`) rather
than deleted. That keeps the movement log intact, lets auditors see what left,
and is what the occupancy history is computed from.

### UI structure

- `api.ts` — typed fetch wrapper; one error shape; a 401 on an authenticated
  call logs the user out with a message.
- `auth.tsx` — session context, `can.*` helpers mirroring backend permissions.
- `usePolling.ts` — fetch-on-interval hook, paused while the tab is hidden.
- Pages: `MapPage` (map, details panel, load/unload dialogs), `ShuttlePage`,
  `DashboardPage` (lazy-loaded with the chart library), `UsersPage`, `LoginPage`.
- Route guards hide pages a role cannot use; the backend enforces the same rules.

## 3. Workflows and permissions

| Action | Admin | Technician | Auditor | Enforced by |
| --- | :-: | :-: | :-: | --- |
| View map, pallet details, shuttle, movements | ✓ | ✓ | ✓ | `IsAuthenticated` |
| Load / unload | ✓ | ✓ | ✗ | `CanOperateStock` (403) |
| Put a location on hold / release it | ✓ | ✓ | ✗ | `CanOperateStock` (403) |
| Edit own name, email, picture; change own password; sign out everywhere | ✓ | ✓ | ✓ | `IsAuthenticated`, own account only |
| Dashboard | ✓ | ✗ | ✓ | `CanViewDashboard` (403) |
| Create users, set role (auditor/technician), reset password, remove/restore access | ✓ | ✗ | ✗ | `IsAdmin` (403) |

**Load:** dialog with pallet number, barcode, product, quantity and a
destination picker that only lists currently free storage locations (clicking a
free cell pre-selects it). On success the response includes the new warehouse
state, the map updates immediately, the new pallet is selected and a toast
confirms it. On failure the dialog stays open with the server's message and the
offending field highlighted.

**Unload:** select an occupied cell → details panel → "Unload to A1" →
confirmation naming the pallet. The request sends the `pallet_id` the user saw;
if the location now holds something else the server refuses (`409 stale_state`).

**Location holds:** select a free location → "Put on hold" → reason (required,
3–200 characters, quick-pick chips). The tile turns yellow with an "On hold"
label, the reason and who placed it appear in the details panel, it disappears
from the Load destination list, and the API refuses a load (`409
location_on_hold`). "Release hold" makes it free again. Decisions:

- Only **empty** locations can be held ("unload first, then hold"). This keeps
  the three states exclusive, so occupied + on hold + free = 24 at every moment
  and the history chart stacks cleanly. The cost: a damaged bay that still holds
  a pallet must be unloaded before it is flagged.
- Released holds are kept, so auditors see hold history with reasons.
- Technicians and admins manage holds (it is an operational action); auditors
  stay read-only.

**Shuttle:** one shuttle, as the brief specifies ("one shuttle's identifier,
status and battery percentage"). The page also lists recent trips, since each
load/unload is one A1↔location trip. A fleet was deliberately not added.

**Profile & security:** every user can edit their name, email and picture,
change their password (current password required; other sessions are signed
out, this one stays) and sign out of all devices. Role and username are not
self-editable.

**Filters (auditor/admin dashboard):** pallet inventory by text (pallet, barcode,
product), status (in stock / unloaded / all), location and loaded date range;
movement log by text, type, user and date range. Filtering is done by the API
(`/api/pallets/`, `/api/movements/` query parameters, dates inclusive in
`WMS_TIME_ZONE`), and both tables export the filtered rows to CSV. The Users
page filters by name/username/email, role and status in the browser (the list is
small).

**Live updates:** the map polls `/api/warehouse/` every 3 s (dashboard and
shuttle every 5 s), well within the 5-second requirement for map changes.

**User admin decisions:**

- Admins can create/edit **auditors and technicians only**. Admin accounts are
  managed with Django tooling (`seed_demo`, `createsuperuser`, Django admin).
  An admin also cannot edit their own account in this screen. This removes the
  "last admin locks everyone out" failure mode.
- "Remove access" **deactivates** the user (not hard delete) so loaded/unloaded
  history stays attributable; it can be restored. Deactivation, role change and
  password reset all revoke that user's tokens, so an open session is signed out
  on its next request (the Playwright suite checks this).
- Passwords: Django validators (min 12, not common, not all numeric, not too
  similar to username) plus no whitespace and max 128.

## 4. Validation and failure handling

| Rule | Where | Response |
| --- | --- | --- |
| Pallet number `^[A-Za-z0-9][A-Za-z0-9-]{0,31}$`, normalised to upper case | UI + API | 400 field error |
| Barcode 4–64 letters/digits | UI + API | 400 |
| Product name 2–120 chars (whitespace collapsed) | UI + API | 400 |
| Quantity integer 1–100,000 | UI + API | 400 |
| Location must be B1…E5 style, not A1, must exist and be storage | UI + API | 400 |
| Destination already occupied | API (row lock + DB constraint) | 409 `location_occupied` |
| Pallet number / barcode already in stock (re-use allowed after it leaves) | API + DB constraint | 409 `duplicate_pallet` / `duplicate_barcode` |
| Unload an empty location | API | 409 `location_empty` |
| Unload when a different pallet is now there | API | 409 `stale_state` |
| Shuttle `offline` or `maintenance` | API | 409 `shuttle_unavailable` (stock operations paused) |
| Race that slips past the checks | DB unique constraint → `IntegrityError` | 409 `conflict`, nothing written |
| Unknown / wrong password / deactivated user | API | identical 401 message (no user enumeration) |
| Too many login attempts | DRF throttle | 429 |
| Expired / revoked token | API | 401 → UI returns to login with a message |
| API unreachable | UI | warning banner; last known map stays visible; polling keeps retrying |

Each load/unload runs in one transaction: pallet change, movement row and
shuttle "last task" update commit together or not at all.

## 5. Historical occupancy chart

**Chart form.** A diverging "pill" chart (custom React/CSS component, no chart
library): for each day a red pill rises from the zero line for occupied
locations, a yellow pill sits on top of it for locations on hold, and a green
pill hangs below the line for free locations. Because the three always sum to
24, the up and down pills together read as the full capacity. Hovering or
focusing a day shows exact values; the table under the chart lists them too.
The ‹ › buttons page back week by week (`/api/occupancy-history/?end=YYYY-MM-DD`)
down to the first recorded activity; "next" is disabled on the current week.


**Definition of a daily value.** For each of the last seven calendar days
(today and the six before it, in `WMS_TIME_ZONE`, default UTC):

- **Occupied** = number of pallets whose `loaded_at ≤ end of day` and whose
  `unloaded_at` is empty or `> end of day`; end of day is 23:59:59.999999.
- **Free** = 24 − occupied.
- **On hold** = locations with an active hold at that moment; **free** = 24 −
  occupied − on hold.
- **Today** uses the current moment instead of end of day, so the last bar is
  live and always equals the map's current count.
- The table under the chart also shows the day's **peak** occupancy and the
  number of loads and unloads.

**Relationship to current state.** History is not a separate fake table. It is
computed from the same pallet records that drive the map, so a load or unload
done now changes today's bar immediately, and past days stay as they were.

**Sample data.** `seed_demo` (on a database with no pallets) replays a fixed
pseudo-random script (`random.Random(20261201)`): 9 opening pallets the day
before the window, then for each of the 7 days a few morning unloads, afternoon
loads, and adjustments so end-of-day occupancy follows 11, 14, 12, 16, 18, 15,
13. Two sample holds are added on locations that were empty for the whole
hold window (one released earlier in the week, one still active). Timestamps are relative to the day the seed runs, so the chart always shows
the last seven days. Re-running the seed on a used database does nothing to
stock. The result on a fresh database: 29 pallets, 45 movements, 13 in stock.

## 6. Trade-offs

- **Polling over WebSockets** — simplest thing that meets "within five seconds",
  works on free hosting (no sticky connections), cheap at this data size.
- **Bearer token in localStorage over cookie sessions** — avoids CSRF and
  cross-site cookie issues between two different hosted domains; the cost is
  XSS exposure, mitigated by React escaping and no `dangerouslySetInnerHTML`.
- **Own token model** instead of DRF's `authtoken`: DRF allows one token per
  user, so logging out in one tab would log out every tab and every test.
- **Pallet rows kept after unload** — slightly more complex queries
  (`status = in_stock` everywhere) in exchange for real history.
- **Computed history** instead of nightly snapshots — always consistent with the
  log; O(days × pallets) which is trivial at 24 locations. A large warehouse
  would want a materialised daily snapshot table.
- **SQLite locks**: `select_for_update` does nothing on SQLite; correctness
  there relies on SQLite's single writer plus the unique constraints.

## 7. Deferred / not done

- Holding a location that still contains a pallet (see holds above).
- No pallet move between storage locations, no editing of pallet data after load.
- Shuttle status/battery are static DB values (as allowed); no UI to edit them.
- No password change for the signed-in user, no forgot-password flow.
- No audit export (CSV) and no pagination beyond 200 rows in the pallet list.
- Accessibility checked by keyboard and labels only, not with a screen-reader audit.
