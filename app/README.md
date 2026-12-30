# MockJet App

An independent flight search and booking practice application for QA engineers. The existing MockJet interface and test selectors are retained, with an Express backend and SQLite persistence. No automation framework is bundled or required.

## Running as the embedded Playwright application

From the automation repository root, run `npm ci`, `npm --prefix app ci`, and `npx playwright install chromium` once. Set the root `.env` using its example, then run `npm test`. Playwright starts the app on port 4000, waits for the database health check, and stops its server when the run finishes. SQLite data is stored in `app/data/mockjet.sqlite` by default; no Docker or separate database setup is necessary.

## Quick start (Node.js — no Docker required)

Prerequisites: Git and Node.js 22.22.1 or newer.

```bash
cd app
npm ci
npm start
```

Open http://localhost:3000. Health: http://localhost:3000/api/health.

The application creates `data/mockjet.sqlite`, runs migrations and optionally seeds demo data before accepting requests. SQLite is built into Node.js; there is no separate database server to start. The file is ignored by Git and persists between restarts. Stop the app with Ctrl+C.

Copy `.env.example` to `.env` only if you need to override the defaults. For example, set `PORT=4000` when integrating into a Playwright project. Set `MOCKJET_DB_PATH` to choose a separate database file for a QA run. Use a unique path for independent concurrent runs. Do not delete a database while the app is running.

Optional Docker: `docker compose up --build -d` runs just the application with a dedicated SQLite volume. Stop with `docker compose down`; this preserves the database. Docker is not required for normal usage.

## Demo accounts

All these intentionally synthetic demo accounts use the password `Test1234!`. They are available when `MOCKJET_SEED_DEMO=true` (the default for local development).

| Membership | Primary user | Additional users |
| --- | --- | --- |
| Regular (API tier: basic) | test@mockjet.dev | basic2@mockjet.dev, basic3@mockjet.dev |
| Silver | silver@mockjet.dev | silver2@mockjet.dev, silver3@mockjet.dev |
| Gold | gold@mockjet.dev | gold2@mockjet.dev, gold3@mockjet.dev |
| Locked | locked@mockjet.dev | — |

The three primary active accounts have sample bookings in confirmed, checked-in and/or cancelled status. Seed data is inserted once, not recreated after normal use, and sample travel dates are fixed. Additional accounts start empty. Use dynamic users for independent, repeatable tests instead of sharing mutable demo accounts.

## Independent app development

`npm run dev` watches application source; `npm run migrate` initializes the configured database without serving HTTP. `npm test` runs application integration checks against temporary SQLite files without touching demo data.

## QA integration and parallel execution

See [QA data management](docs/qa-data-management.md) and the [OpenAPI specification](public/openapi.json), served at `/openapi.json`.

- SQLite uses WAL mode, foreign keys and a five-second busy timeout. Writes are serialized; database transactions contain no asynchronous operations. Independent test runs should use different SQLite files.
- Every login creates an independent server-side session cookie; logging out invalidates only that token.
- Assign each worker or test a separate run ID and dynamically provision users as needed. Profile and booking mutations are user-owned.
- Confirmation codes are globally unique at the database level. Check-in and cancellation use an atomic compare-and-update to prevent lost updates.
- Test-run cleanup removes only the users and bookings in that run and cascades their sessions. Wait until all work for the run completes before cleanup; do not reset the database during parallel execution.
- Guest bookings are persisted, returned to the guest when created, and not exposed in another account's list. For scoped guest cleanup, include the authorized test-run headers with the booking request.
- Flight search is deliberately mock data: a deterministic route/date/cabin generator returns consistent results. Seats are simulated per search, not a globally reserved inventory. Payment is simulated; use fake details only. No full card number is stored.
- The application is a QA practice environment, not a real airline or production commerce system. Do not enter personal or payment information. Keep the demo deployment local or behind private access.

## Project structure

```text
public/           Existing HTML, CSS, JS and OpenAPI contract
src/app.js        HTTP routes and business rules
src/catalog.js    Deterministic flights and initial demo data
src/db.js         SQLite connection and synchronous transactions
src/migrate.js    Versioned migration and seed runner
src/security.js   Password and session helpers
src/server.js     Application lifecycle
db/migrations/    SQLite schema
docs/             App and QA integration documentation
compose.yaml      Optional single application service
Dockerfile        Application container
```

## Configuration

The sample environment file describes all supported variables. For test APIs, explicitly enable `MOCKJET_TEST_API_ENABLED=true` and supply a unique `MOCKJET_TEST_API_TOKEN` (24+ characters). Disable demo seeding and test APIs for any production-mode deployment; the server refuses to start in production with either enabled. Set secure cookies when serving over HTTPS, and use real secret management. Existing demo accounts remain in an already seeded database; use a fresh database if disabling demo accounts. SQLite uses a local database file; no database credentials are needed.
