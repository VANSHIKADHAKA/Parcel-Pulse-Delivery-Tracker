import { Router } from "express";
import { randomUUID } from "node:crypto";

const router = Router();

type Status = "Pending" | "Picked Up" | "In Transit" | "Out for Delivery" | "Delivered" | "Failed";
type Agent = { id: string; name: string; initials: string; phone: string; zone: string; status: "Available" | "On route" | "Offline"; activeOrders: number; distance: number };
type Timeline = { id: string; status: string; label: string; note: string; timestamp: string; actor: string };
type Order = { id: string; trackingCode: string; customerName: string; customerPhone: string; pickupAddress: string; dropAddress: string; pickupZone: string; dropZone: string; orderType: "B2B" | "B2C"; paymentType: "Prepaid" | "COD"; status: Status; charge: number; billableWeight: number; volumetricWeight: number; actualWeight: number; package: string; createdAt: string; eta: string; agent: Agent | null; timeline: Timeline[] };

const agents: Agent[] = [
  { id: "ag-1", name: "Rohan Mehta", initials: "RM", phone: "+91 98765 23410", zone: "Central", status: "On route", activeOrders: 4, distance: 1.8 },
  { id: "ag-2", name: "Ananya Rao", initials: "AR", phone: "+91 98201 18022", zone: "East", status: "Available", activeOrders: 1, distance: 2.4 },
  { id: "ag-3", name: "Kabir Singh", initials: "KS", phone: "+91 99102 77651", zone: "North", status: "Available", activeOrders: 0, distance: 3.1 },
  { id: "ag-4", name: "Maya Iyer", initials: "MI", phone: "+91 99004 53118", zone: "West", status: "Offline", activeOrders: 2, distance: 6.7 },
];
const zones = [
  { id: "z-central", name: "Central", areaCount: 12, activeOrders: 18, color: "amber" },
  { id: "z-east", name: "East", areaCount: 9, activeOrders: 11, color: "cyan" },
  { id: "z-north", name: "North", areaCount: 14, activeOrders: 9, color: "violet" },
  { id: "z-west", name: "West", areaCount: 8, activeOrders: 7, color: "rose" },
];
const rates = [
  { id: "r-1", route: "Central → Central", orderType: "B2B", rate: 42, codSurcharge: 18 },
  { id: "r-2", route: "Central → Central", orderType: "B2C", rate: 55, codSurcharge: 25 },
  { id: "r-3", route: "Central → East", orderType: "B2B", rate: 68, codSurcharge: 18 },
  { id: "r-4", route: "Central → East", orderType: "B2C", rate: 84, codSurcharge: 25 },
  { id: "r-5", route: "Central → North", orderType: "B2C", rate: 92, codSurcharge: 25 },
];
const now = new Date();
const ago = (mins: number) => new Date(now.getTime() - mins * 60000).toISOString();
const event = (status: string, label: string, note: string, mins: number, actor: string): Timeline => ({ id: randomUUID(), status, label, note, timestamp: ago(mins), actor });
const seeded = (id: string, code: string, name: string, pickup: string, drop: string, pz: string, dz: string, status: Status, charge: number, weight: number, agent: Agent | null, minutes: number): Order => ({
  id, trackingCode: code, customerName: name, customerPhone: "+91 98765 43210", pickupAddress: pickup, dropAddress: drop, pickupZone: pz, dropZone: dz, orderType: "B2C", paymentType: status === "Delivered" ? "Prepaid" : "COD", status, charge, billableWeight: weight, volumetricWeight: weight - 0.2, actualWeight: weight, package: "Small parcel", createdAt: ago(minutes + 210), eta: new Date(now.getTime() + (status === "Delivered" ? -60 : 95) * 60000).toISOString(), agent, timeline: [event("Pending", "Order placed", "Charge confirmed and pickup queued", minutes + 210, "System"), ...(status !== "Pending" ? [event("Picked Up", "Picked up", "Parcel scanned at origin", minutes + 170, agent?.name ?? "System")] : []), ...(status === "In Transit" || status === "Out for Delivery" || status === "Delivered" ? [event("In Transit", "In transit", "Moving through the city network", minutes + 90, agent?.name ?? "System")] : []), ...(status === "Out for Delivery" ? [event("Out for Delivery", "Out for delivery", "Agent is on the final leg", minutes, agent?.name ?? "System")] : []), ...(status === "Delivered" ? [event("Delivered", "Delivered", "Handed over successfully", minutes, agent?.name ?? "System")] : [])],
});
let orders: Order[] = [
  seeded("ord-1", "PP-10482", "Meera Kapoor", "Koramangala 4th Block", "Indiranagar 100ft Road", "Central", "East", "Out for Delivery", 109, 1.4, agents[0], 12),
  seeded("ord-2", "PP-10481", "Arjun Nair", "HSR Layout Sector 2", "Whitefield Main Road", "Central", "East", "In Transit", 138, 2.1, agents[1], 38),
  seeded("ord-3", "PP-10479", "Nisha Menon", "Rajajinagar 2nd Block", "Malleshwaram 8th Cross", "West", "North", "Delivered", 84, 0.8, agents[2], 74),
  seeded("ord-4", "PP-10477", "Thea Joseph", "Jayanagar 3rd Block", "Marathahalli Bridge", "Central", "East", "Failed", 109, 1.4, agents[0], 160),
  seeded("ord-5", "PP-10476", "Vikram Shah", "Yeshwanthpur", "Hebbal Flyover", "North", "North", "Picked Up", 72, 1.0, agents[2], 185),
];

function zoneFor(address: string) { const a = address.toLowerCase(); if (a.includes("whitefield") || a.includes("indiranagar") || a.includes("marathahalli")) return "East"; if (a.includes("hebbal") || a.includes("malleshwaram") || a.includes("yeshwanthpur")) return "North"; if (a.includes("rajajinagar") || a.includes("jayanagar")) return "West"; return "Central"; }
function rateFor(pickup: string, drop: string, type: "B2B" | "B2C", cod: boolean) { const route = `${pickup} → ${drop}`; const row = rates.find((r) => r.route === route && r.orderType === type) ?? rates.find((r) => r.route.endsWith(`→ ${drop}`) && r.orderType === type) ?? { rate: 65, codSurcharge: type === "B2C" ? 25 : 18 }; return row.rate + (cod ? row.codSurcharge : 0); }

router.get("/dashboard/summary", (_req, res) => { const active = orders.filter((o) => !["Delivered", "Failed"].includes(o.status)); res.json({ activeOrders: active.length, deliveredToday: orders.filter((o) => o.status === "Delivered").length + 27, failedDeliveries: orders.filter((o) => o.status === "Failed").length + 2, availableAgents: agents.filter((a) => a.status === "Available").length, revenueToday: 18420, onTimeRate: 94.6, statusBreakdown: { "Out for Delivery": 18, "In Transit": 11, "Picked Up": 9, Delivered: 34, Failed: 3 }, recentActivity: orders.slice(0, 4).map((o) => ({ id: o.id, orderId: o.trackingCode, label: o.timeline.at(-1)?.label ?? "Order updated", detail: `${o.customerName} · ${o.dropZone}`, time: o.timeline.at(-1)?.timestamp ?? now.toISOString(), tone: o.status === "Failed" ? "danger" : o.status === "Delivered" ? "success" : "active" })) }); });
router.get("/orders", (req, res) => { let result = orders; if (req.query.status) result = result.filter((o) => o.status === req.query.status); if (req.query.zone) result = result.filter((o) => o.pickupZone === req.query.zone || o.dropZone === req.query.zone); if (req.query.agentId) result = result.filter((o) => o.agent?.id === req.query.agentId); res.json(result.map(({ timeline: _timeline, ...order }) => order)); });
router.post("/orders", (req, res) => { const b = req.body; const pickupZone = zoneFor(b.pickupAddress); const dropZone = zoneFor(b.dropAddress); const volumetricWeight = (Number(b.length) * Number(b.width) * Number(b.height)) / 5000; const billableWeight = Math.max(Number(b.actualWeight), volumetricWeight); const charge = Math.round(rateFor(pickupZone, dropZone, b.orderType, b.paymentType === "COD") * billableWeight); const order: Order = { id: randomUUID(), trackingCode: `PP-${10500 + orders.length}`, customerName: b.customerName, customerPhone: b.customerPhone, pickupAddress: b.pickupAddress, dropAddress: b.dropAddress, pickupZone, dropZone, orderType: b.orderType, paymentType: b.paymentType, status: "Pending", charge, billableWeight: Number(billableWeight.toFixed(2)), volumetricWeight: Number(volumetricWeight.toFixed(2)), actualWeight: Number(b.actualWeight), package: b.package, createdAt: now.toISOString(), eta: new Date(now.getTime() + 24 * 3600000).toISOString(), agent: null, timeline: [event("Pending", "Order placed", "Charge calculated and pickup queued", 0, "System")] }; orders = [order, ...orders]; const { timeline: _timeline, ...response } = order; res.status(201).json(response); });
router.get("/orders/:id", (req, res) => { const order = orders.find((o) => o.id === req.params.id); if (!order) return res.status(404).json({ error: "Order not found" }); return res.json(order); });
router.patch("/orders/:id/status", (req, res) => { const order = orders.find((o) => o.id === req.params.id); if (!order) return res.status(404).json({ error: "Order not found" }); order.status = req.body.status; order.timeline.push(event(req.body.status, req.body.status, req.body.note ?? "Status updated", 0, req.body.actor ?? "Dispatcher")); return res.json(order); });
router.post("/orders/:id/assign", (req, res) => { const order = orders.find((o) => o.id === req.params.id); if (!order) return res.status(404).json({ error: "Order not found" }); const selected = req.body.mode === "manual" ? agents.find((a) => a.id === req.body.agentId) : agents.filter((a) => a.status === "Available").sort((a, b) => a.distance - b.distance)[0]; if (!selected) return res.status(400).json({ error: "No available agent" }); order.agent = selected; return res.json(order); });
router.post("/orders/:id/reschedule", (req, res) => { const order = orders.find((o) => o.id === req.params.id); if (!order) return res.status(404).json({ error: "Order not found" }); order.status = "Pending"; order.eta = new Date(`${req.body.date}T12:00:00`).toISOString(); order.timeline.push(event("Pending", "Delivery rescheduled", `New attempt scheduled for ${req.body.date}`, 0, "Customer")); order.agent = agents.filter((a) => a.status === "Available").sort((a, b) => a.distance - b.distance)[0] ?? null; return res.json(order); });
router.get("/agents", (_req, res) => res.json(agents));
router.get("/zones", (_req, res) => res.json(zones));
router.get("/rates", (_req, res) => res.json(rates));
export default router;
