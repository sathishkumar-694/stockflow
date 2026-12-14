# StockFlow

StockFlow is an inventory management application with a React/Vite/Tailwind client and an Express/Mongoose API.

## Prerequisites

- Node.js 20.19 or newer
- MongoDB running as a replica set (transactions are required for inventory updates)

## Local setup

1. Install workspace dependencies from the repository root with `npm install`.
2. Copy `server/.env.example` to `server/.env` and set a private `JWT_SECRET` and a replica-set `MONGODB_URI`.
3. Start the API with `npm run dev:server`.
4. In another terminal, start the client with `npm run dev:client`.

The API listens on port 3000 by default. Vite proxies `/api` requests to the API. The health endpoint is `GET /api/v1/health`.

## Workspace commands

- `npm run dev:client` — start Vite.
- `npm run dev:server` — start the API with Node watch mode.
- `npm run build` — build the client.
- `npm run lint` — lint the client.
- `npm test` — run server tests once they are added in the implementation phase.
