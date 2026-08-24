# Parcel Pulse

Parcel Pulse is a last-mile delivery control room with transparent rate calculation, agent assignment, and immutable tracking history.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/parcel-pulse` — React/Vite application and visual product surface
- `artifacts/api-server/src/routes/operations.ts` — delivery operations API and seeded review data
- `lib/api-spec/openapi.yaml` — source-of-truth API contract
- `lib/db/src/schema/parcel-pulse.ts` — Drizzle schema for zones, agents, rates, orders, and tracking events
- `docs/system-design.md` — system design write-up

## Architecture decisions

- The frontend uses generated OpenAPI hooks rather than hand-written fetch wrappers.
- Tracking history is append-only; the current status is only a fast summary field.
- Rate calculation exposes volumetric weight and billable weight so customers can understand the charge.
- Auto-assignment ranks available agents by proximity and rescheduling always performs a fresh assignment.

## Product

Dispatchers can monitor the network, create and filter orders, assign agents, update status, and inspect the full history of a delivery. Customers can see the charge before confirmation and reschedule a failed delivery. Admin views cover agents, zones, and rate cards.

## User preferences

The user asked for a distinctive, human-written implementation rather than a generic AI-looking dashboard, with short comments and everything needed for a GitHub repository.

## Gotchas

- Run API codegen after changing `lib/api-spec/openapi.yaml`.
- The API server currently uses deterministic seeded in-memory operations data for immediate review; the Drizzle schema is the persistence boundary for the next implementation step.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
