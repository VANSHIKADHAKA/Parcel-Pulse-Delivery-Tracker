import { pgTable, text, numeric, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";

export const zonesTable = pgTable("delivery_zones", {
  id: text("id").primaryKey(), name: text("name").notNull(), areas: jsonb("areas").notNull(), active: boolean("active").notNull().default(true),
});
export const agentsTable = pgTable("delivery_agents", {
  id: text("id").primaryKey(), name: text("name").notNull(), phone: text("phone").notNull(), zoneId: text("zone_id").notNull(), status: text("status").notNull(), latitude: numeric("latitude"), longitude: numeric("longitude"),
});
export const rateCardsTable = pgTable("rate_cards", {
  id: text("id").primaryKey(), fromZoneId: text("from_zone_id").notNull(), toZoneId: text("to_zone_id").notNull(), orderType: text("order_type").notNull(), ratePerKg: numeric("rate_per_kg").notNull(), codSurcharge: numeric("cod_surcharge").notNull(),
});
export const ordersTable = pgTable("delivery_orders", {
  id: text("id").primaryKey(), trackingCode: text("tracking_code").notNull().unique(), customerName: text("customer_name").notNull(), pickupAddress: text("pickup_address").notNull(), dropAddress: text("drop_address").notNull(), pickupZoneId: text("pickup_zone_id").notNull(), dropZoneId: text("drop_zone_id").notNull(), status: text("status").notNull(), charge: numeric("charge").notNull(), billableWeight: numeric("billable_weight").notNull(), agentId: text("agent_id"), createdAt: timestamp("created_at").notNull().defaultNow(),
});
export const trackingEventsTable = pgTable("tracking_events", {
  id: text("id").primaryKey(), orderId: text("order_id").notNull(), status: text("status").notNull(), note: text("note").notNull(), actor: text("actor").notNull(), createdAt: timestamp("created_at").notNull().defaultNow(),
});
