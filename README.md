# Parcel Pulse

Parcel Pulse is a last-mile delivery control room for customer orders, dispatchers, and delivery agents. It makes the two hard parts of delivery software visible: **why an order costs what it costs** and **why an agent was assigned**.

## What is included

- Dispatcher dashboard with live operational summary and recent activity
- Order list with status, zone, and agent filters
- New order flow with pickup/drop zone detection and pre-confirmation charge calculation
- Order detail with an immutable tracking timeline
- Manual or nearest-available-agent assignment
- Failed delivery rescheduling with a fresh agent assignment
- Agent availability view
- Admin-configurable zones and rate-card view
- Typed OpenAPI contract, generated React Query client, Drizzle schema, and seeded demo API data

## Run locally

```bash
pnpm install
cp .env.example .env
pnpm --filter @workspace/api-server run dev
# in a second terminal
pnpm --filter @workspace/parcel-pulse run dev
```

The Replit workflows already provide `PORT` and `BASE_PATH`. For a plain local shell, use `PORT=5000 BASE_PATH=/ pnpm --filter @workspace/parcel-pulse run dev` for the frontend and `PORT=3000 pnpm --filter @workspace/api-server run dev` for the API.

## Environment

`DATABASE_URL` is used by the Drizzle package for schema management. `SESSION_SECRET` is reserved for the authentication provider/session layer. The first build runs with seeded API data so it can be reviewed without a third-party account.

## API

The source of truth is `lib/api-spec/openapi.yaml`. Regenerate clients after changing it:

```bash
pnpm --filter @workspace/api-spec run codegen
```

Main routes:

- `GET /api/dashboard/summary`
- `GET|POST /api/orders`
- `GET /api/orders/:id`
- `PATCH /api/orders/:id/status`
- `POST /api/orders/:id/assign`
- `POST /api/orders/:id/reschedule`
- `GET /api/agents`
- `GET /api/zones`
- `GET /api/rates`

## GitHub setup

```bash
git init
git add .
git commit -m "Build Parcel Pulse delivery tracker"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/parcel-pulse.git
git push -u origin main
```

Before pushing, create `.env` from `.env.example` and keep it untracked. The included `.gitignore` protects local environment files, build output, and editor files.

## Data model

`lib/db/src/schema/parcel-pulse.ts` contains the normalized tables for zones, agents, rate cards, delivery orders, and tracking events. Tracking events are append-only: changing an order status creates a new event rather than rewriting the past. Apply the development schema with:

```bash
pnpm --filter @workspace/db run push
```

## Rate calculation

1. Zone detection maps pickup and drop address text to configured zones.
2. Volumetric weight is `length × width × height ÷ 5000`.
3. Billable weight is the higher of actual and volumetric weight.
4. The engine selects the B2B/B2C rate card for the pickup-to-drop route.
5. COD surcharge is added only for COD orders.
6. Final charge is `selected rate × billable weight`, rounded to the nearest rupee.

The UI shows the weight comparison and the charge inputs before the order is confirmed, so the result is explainable instead of being a mystery total.

## System design

See [`docs/system-design.md`](docs/system-design.md) for the design write-up covering zone detection, assignment, history, and failed deliveries.

## Checks

```bash
pnpm run typecheck
pnpm --filter @workspace/parcel-pulse run build
```
