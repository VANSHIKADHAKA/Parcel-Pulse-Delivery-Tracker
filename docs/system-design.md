# Parcel Pulse system design

Parcel Pulse is organized around a small set of operational facts: an order has two locations, one commercial pricing context, one current status, and a history of events that should never be rewritten. The API contract is defined in OpenAPI first and generates the client hooks used by the React frontend. This keeps the UI honest about request and response shapes while leaving pricing and assignment decisions on the server.

## Rate calculation engine

The calculation pipeline first resolves each free-form address to an operational zone. In production, this resolver can be backed by a geocoder or an admin-maintained area dictionary; the demo resolver uses configured area keywords so the behavior is deterministic and easy to inspect. The engine computes volumetric weight as `L × B × H / 5000`, compares it to actual scale weight, and uses the larger value as billable weight. It then selects a rate card by pickup zone, drop zone, and order type (B2B or B2C). COD is not a separate rate card: its configured surcharge is added only when payment type is COD. The final amount is rate per kilogram multiplied by billable weight, rounded to the nearest rupee.

Rate cards belong in data rather than code. The schema has separate from-zone, to-zone, order-type, base-rate, and COD-surcharge columns. That lets an admin change pricing without a deployment and makes the pricing explanation reproducible in an audit. The create-order response returns billable weight and both component weights, not only the total.

## Zone detection

Zone detection is intentionally isolated from the pricing engine. That boundary lets the system graduate from area keywords to a postal-code map, geocoding provider, or polygon lookup without changing the charge logic. An order stores both resolved zone IDs, so later changes to the resolver do not silently change an existing shipment’s commercial context. Address parsing should be treated as a confidence-bearing operation in production; low-confidence results can be held for dispatcher confirmation.

## Auto-assignment

An agent has an availability state, current zone, active-order count, and optional coordinates. Auto-assignment filters to available agents, then ranks by distance from the pickup point. Distance is a zone-level estimate in the demo, but the stored latitude/longitude fields support a Haversine or routing distance implementation later. Manual assignment remains available to dispatchers when customer priority, skill, or route balancing matters more than proximity. Assignment is also repeated after a failed delivery so the next attempt does not inherit a stale or unavailable rider.

## Status history and failed deliveries

The current status is a convenience field for fast list queries. The audit trail is the append-only tracking-events table: every change records status, note, actor, and timestamp. The API never edits an old event. This makes the timeline suitable for customer tracking and for an admin investigating an exception.

A failed attempt keeps the order visible as Failed and creates the customer-facing reschedule path. When a new date is submitted, the server appends a reschedule event, returns the order to Pending, updates the ETA, and chooses a currently available agent. Notifications are an explicit seam in the status mutation handler: production can publish an event to an email/SMS worker without putting delivery updates on the request path. This keeps status changes reliable even if a notification provider is temporarily unavailable.

## Trade-offs

The first reviewable build includes seeded data and a deterministic in-memory operations service so the entire product can be evaluated immediately. The Drizzle schema is included and pushed to the development database as the persistence boundary for the next step. Authentication and provider-backed email/SMS delivery should be connected before production launch; the UI already keeps the role surfaces separate so Clerk or another approved identity provider can be added without redesigning the operational model.
