# CostLog

CostLog records engineering events and cost evidence. Cost values use `null` for unknown, `0` for neutral, positive values for increases, and negative values for savings. Evidence describes observations and does not establish that an event caused a cost change.

## Requirements and setup (Windows PowerShell)

Use Node.js 20.19.0 or newer, npm, and a MongoDB replica set. Ingestion uses transactions to create the Service and Change together. For local setup, start MongoDB with `--replSet rs0 --bind_ip 127.0.0.1`, then run `rs.initiate()` once in `mongosh` and wait for the node to become primary. The example environment files use `rs0`.

From the repository root:

```powershell
npm.cmd install
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
npm.cmd run dev
```

The API runs at `http://localhost:5000` and the client at `http://localhost:5173`. Configure `MONGODB_URI` in `server/.env` for development. The health endpoint is `GET /api/health`.

## Stage 2 API

- `POST /api/services` creates a service.
- `GET /api/services` returns paginated services.
- `GET /api/services/:id?page=1&limit=20` returns a service and paginated recent changes.
- `POST /api/ingest` records an idempotent simulated event. A replay returns `duplicate_ignored` and does not overwrite the original record.

Stage 2 does not include cost aggregation or client data workflows. Dashboard figures remain sample data.

## Dedicated test database

Set `MONGODB_TEST_URI` in `server/.env` to a separate database whose name ends in `_test` (the example uses `costlog_test`). The integration suite refuses any database name that does not end in `_test` or `-test`; it clears only its collections in that dedicated database. Never point `MONGODB_TEST_URI` at the development database. Tests await Service and Change index initialization before concurrency checks.

## Verification

Run from the repository root:

```powershell
npm.cmd install
npm.cmd run test --workspace server
npm.cmd run build --workspace client
npm.cmd audit
```

The server test command includes the existing health checks and Stage 2 API/ingestion cases. The client build should continue to succeed with the Stage 1 shell unchanged. Review audit findings after install.
