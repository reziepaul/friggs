# CostLog

CostLog is a foundation for recording engineering changes and their estimated or measured monthly cost impact. Unknown values remain unknown, zero is neutral, and negative amounts indicate savings; the interface does not claim that a change caused an outcome. The Stage 1 dashboard values are sample data only.

## Requirements

- Node.js 20.19.0 or newer and npm
- MongoDB available at the URI configured in `server/.env` to start the API

## Local setup (Windows PowerShell)

From the repository root:

```powershell
npm.cmd install
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
npm.cmd run dev
```

The client runs at `http://localhost:5173`, and the API health endpoint is `http://localhost:5000/api/health`. The server validates its environment at startup. Set `MONGODB_URI` in `server/.env` to your local MongoDB URI; keep secrets out of committed files.

## Checks

```powershell
npm.cmd run test --workspace server
npm.cmd run build --workspace client
npm.cmd audit
```

The health tests use controlled database status and Supertest, so they do not connect to or modify a development database. The client build creates static files in `client/dist`.

## Stage 1 scope

This stage provides the workspace, validated server configuration, MongoDB connection, process/database health endpoint, responsive dark client shell, client-side navigation, and local setup. Dashboard numbers are illustrative. Analytics backed by stored data and change, project, or reporting workflows are for later stages.
