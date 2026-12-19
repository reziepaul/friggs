# CostLog

CostLog helps engineering teams document deployments and other changes alongside engineer-supplied monthly cost estimates or measurements. It provides a searchable change timeline, review workflow and cost-impact reporting in a responsive MERN application.

**Live demonstration:** [CostLog demo](https://costlog-demo.onrender.com) · [Short guided demonstration](docs/demo.md). Sign in as `reviewer`; the demo password is shared separately with reviewers. The free instance may take a minute to wake up.

## Features

- Simulate engineering events and ingest them through the API.
- Review cost impact with evidence notes and optimistic version checks.
- Search and paginate changes and view service history.
- View recorded increases, savings, unknown impacts and service threshold spikes.
- Download a seven-day Markdown digest and safely replay an event.

`null` means impact is unknown, `0` is neutral, positive values are increases, and negative values are savings. Recorded impacts are not cloud bills and do not establish that an event caused a cost change.

## Requirements and local setup (Windows PowerShell)

- Node.js 20.19.0 or newer and npm
- MongoDB configured as a replica set (transactions require it)

Start a local replica-set member, for example:

```powershell
mongod --replSet rs0 --bind_ip 127.0.0.1 --dbpath C:\data\db
```

In another terminal, initiate it once and wait for it to become primary:

```powershell
mongosh "mongodb://127.0.0.1:27017/admin" --eval "rs.initiate()"
```

From the repository root:

```powershell
npm.cmd install
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
npm.cmd run dev
```

The API is at `http://localhost:5000`; the dark client is at `http://localhost:5173`. `server/.env.example` configures development and a separate `costlog_test` database, both with `replicaSet=rs0`. Keep credentials in local `.env` files, never committed files.

## Architecture

```mermaid
flowchart LR
  U[Engineer] --> R[React client]
  R -->|JSON API| E[Express / Node.js]
  E --> V[Zod validation]
  V --> C[Controllers and Mongoose models]
  C -->|Queries and transactions| M[(MongoDB replica set)]
  C -->|Reports and change data| E
```

**Technologies:** MongoDB, Express.js, React, Node.js, Mongoose, Zod, Vite, Tailwind CSS, React Router, Lucide, dotenv, CORS, Node.js test runner and Supertest.

- **Client:** React, Vite, React Router, Lucide, and Tailwind. The existing responsive dark shell hosts the API-backed overview, searchable timeline, service history, review editor, event simulator, and digest.
- **Server:** Express routes, Zod request validation, Mongoose Service/Change models, MongoDB indexes, and aggregation/report services.
- **Ingestion:** The event identity index plus MongoDB transaction make Service creation and Change insertion safe under replay and races. Replays return the existing Change without overwriting review edits.
- **Reports:** Only non-null recorded values contribute to net/increase/savings values; unknown counts remain separate. Spikes compare positive recorded increases to each Service's current threshold.

## API examples

Create a Service:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/services -ContentType 'application/json' -Body '{"name":"billing-api","environment":"dev"}'
```

Ingest a simulated event:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/ingest -ContentType 'application/json' -Body '{"source":"manual","externalEventId":"demo-001","serviceName":"billing-api","environment":"dev","eventType":"deploy","title":"Tune worker concurrency","summary":"Simulated deployment event","author":"Demo user","occurredAt":"2026-12-19T08:00:00.000Z","simulated":true}'
```

Other Stage 3 endpoints are `GET /api/reports/overview`, `GET /api/changes?q=worker&page=1&limit=20`, `PATCH /api/changes/:id/review`, and `GET /api/reports/digest` (seven-day Markdown). `GET /api/services/:id?page=1&limit=20` returns paginated service history. A stale review version returns HTTP 409.

## Repeatable demo

Use a dedicated local database named `costlog_demo` by setting `MONGODB_URI=mongodb://127.0.0.1:27017/costlog_demo?replicaSet=rs0` in `server/.env`, then run:

```powershell
npm.cmd run seed:demo
```

The seed is idempotent and only inserts missing sample records; it refuses database names without a `_demo` or `-demo` suffix and never clears records. Start the app, open **Simulate event**, submit an event, open its review editor, record an estimate or measurement, then replay the same event. The replay should leave the reviewed record intact. Return to Overview and Digest to see the recorded values. Dashboard amounts are sample demo entries, not billing data.

## Tests and verification

Set `MONGODB_TEST_URI` in `server/.env` to a dedicated replica-set database ending in `_test`, such as `mongodb://127.0.0.1:27017/costlog_test?replicaSet=rs0`. The server test suite rejects other database names, waits for the Service and Change indexes, and only clears test collections in that database. Never point it at development data.

Run from the repository root:

```powershell
npm.cmd install
npm.cmd run test --workspace server
npm.cmd run build --workspace client
npm.cmd audit
```

The server tests include Stage 2 health/service/ingestion cases and Stage 3 review evidence, stale versions, aggregation semantics, threshold spikes, searchable pagination, digest, and end-to-end ingest/review/replay coverage. The client build should pass; report the audit output as returned.

## Access-controlled demo deployment

The Render Blueprint serves the built client and API on the same HTTPS origin. Set `MONGODB_URI` to a dedicated MongoDB replica-set database for the demo and set `COSTLOG_DEMO_PASSWORD` to a randomly generated password of at least 24 characters in the hosting dashboard. Restrict the MongoDB network access list to the hosting service's outbound IP ranges and give the database user access only to the demo database.

Reviewers sign in as `reviewer`. Share the password separately from the link. The password gates the client, assets, and API. Use sample data in this shared demo.

## Code0 development experience

Code0 (also shown as CodeZero in the extension) assisted with these development activities. The checks below describe the verification performed during development.

| Activity | How Code0 helped | Independent verification and outcome |
| --- | --- | --- |
| Stage 1 foundation | Planned and scaffolded the npm workspaces, health API and dark React shell. | Ran the server tests and client build; both passed. The health responses distinguish connected and disconnected database states. |
| Stage 2 data and ingestion | Implemented Service/Change validation, service APIs and idempotent simulated ingestion. Helped address the duplicate replay race with an atomic transaction and a regression test. | Ran integration tests against a dedicated MongoDB replica-set test database. The Stage 2 run passed 7 tests, and replay checks preserved reviewed data. |
| Review and reporting | Implemented evidence validation, version-aware review, overview aggregation and the Markdown digest. Helped correct a stale-version test payload. | Checked the HTTP 409 assertion and cost-evidence validation, then ran the expanded server suite. The Stage 3–6 verification passed 12 tests. |
| Client and final workflow | Built the simulator, review, timeline, service history and digest views, and added a repeatable demo seed and setup guidance. | Ran the client production build and audit, then exercised ingestion, review, replay, overview, history and digest in the browser on the deployed demo. Replay retained the reviewed cost. |

The deployed sign-in layer has additional focused authentication tests. Review the source and run the tests locally to reproduce the behavior.

## Known limitations

- Cost figures are supplied by engineers. There is no live cloud billing or external GitHub, Docker or cloud integration.
- The shared demo account provides access to the same sample data for all reviewers. It is intended for demonstration, with an eight-hour session.
- The Projects navigation is a placeholder. The working flow uses Overview, Changes, service history, Simulate event and Digest.
- Transactions require a MongoDB replica set. Tests delete records in the dedicated test database, so use a separate database.
- The free hosting instance may have a cold start. The local development server has no demo sign-in gate and should stay local.
