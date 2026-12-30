# QA data management API

This application exposes optional, authenticated fixture-management endpoints. They are app-side APIs, independent of any testing framework.

## Enable in a local, isolated environment

In `.env`:

```dotenv
MOCKJET_TEST_API_ENABLED=true
MOCKJET_TEST_API_TOKEN=<generate-a-unique-secret-at-least-24-characters>
```

Generate a token with `openssl rand -hex 32`. Do not commit the token. Restart the application after changes (stop and rerun `npm start`). All fixture endpoints require the `X-MockJet-Test-Token` header. Disabled endpoints return 404; invalid tokens return 403.

Set `MOCKJET_SIMULATE_LATENCY=false` if deterministic UI/API timing is more important than simulating service latency.

## Lifecycle

1. Generate a unique run ID per worker or per independent test, such as a UUID.
2. Provision one or more users, specifying membership tier and account status.
3. Use the returned email/password via ordinary login. That account has no shared profile or booking history.
4. Search and book through the normal UI or REST endpoints. Each session and booking belongs to the correct user.
5. Inspect the run data if needed, then delete that run after all associated requests have finished.

Example (with a token exported into your shell):

```bash
RUN_ID=$(node -e "console.log(crypto.randomUUID())")
BASE_URL=http://localhost:3000
curl -X POST "$BASE_URL/api/test/runs/$RUN_ID/users" \
  -H "X-MockJet-Test-Token: $MOCKJET_TEST_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"tier":"silver","name":"Silver QA User"}'
```

Example response: HTTP 201, with unique email, generated password, name, status, tier and runId. Optional `email` and `password` fields override generation; duplicate emails return 409. Allowed tiers are `regular` (stored and returned as `basic`), `basic`, `silver`, `gold`; statuses are `active`, `locked`.

Inspect and clean up only your run:

```bash
curl "$BASE_URL/api/test/runs/$RUN_ID" \
  -H "X-MockJet-Test-Token: $MOCKJET_TEST_API_TOKEN"
curl -X DELETE "$BASE_URL/api/test/runs/$RUN_ID" \
  -H "X-MockJet-Test-Token: $MOCKJET_TEST_API_TOKEN"
```

The DELETE operation is idempotent. It removes that run's users, their sessions and their bookings; unrelated runs and built-in accounts remain intact. Do not reuse a run ID between independent executions. Do not provision new resources while the same run is being deleted.

For guest bookings, send both `X-MockJet-Test-Token` and `X-MockJet-Test-Run: YOUR_RUN_ID` on `POST /api/book` to make cleanup possible. Untagged guests are intentionally independent of fixture runs. A guest does not need to log in.

## Application APIs

See the machine-readable contract at `/openapi.json`. Core routes:

| Method | Path | Notes |
| --- | --- | --- |
| GET | /api/health | Database readiness |
| GET | /api/airports?q=DTW | Airport search |
| GET | /api/flights?from=DTW&to=JFK&date=2027-05-20&cabin=economy | Deterministic search |
| POST | /api/login | Session cookie; invalid 401, locked 423 |
| POST | /api/logout | Clears current session |
| GET/PATCH | /api/me | Current user profile |
| POST | /api/book | Booking (guest or authenticated); fake payment |
| GET | /api/bookings | Current user's booking list |
| POST | /api/bookings/{code}/checkin | State transition |
| POST | /api/bookings/{code}/cancel | State transition |

Concurrent updates to the same booking may return 409. Trying to access a different user's booking returns 404. No global reset API exists intentionally. Each browser context should have its own logged-in account when mutating data; separate cookies alone do not isolate two workers using one account.

## SQLite and parallel execution

A single app process serves all workers. SQLite serializes writes; WAL permits concurrent readers. Use run-scoped users for mutating tests and clean up after the run. For independent app processes, configure separate `MOCKJET_DB_PATH` values. Do not delete or reset the database while requests are in flight.
