// Pure workspace document helpers. One JSONB document per operator in
// Postgres (public.workspaces.data); same shape for local JSON fallback.
import { seedPlacements } from "./seed.js";
import { seedSettings, seedProspects, seedLinks, seedBookings } from "./seed3.js";

const DELIVERABLE_KEYS = ["copyReceived","bannerReceived","utmLink","published","proofSent","invoiceSent","paymentReceived","renewalAsked"];
const CATEGORY = { "Northwind Analytics": "Analytics", "Fernway Studio": "Design", "Harbor & Pine": "Ops", "Copperline CRM": "CRM", "Atlas Forms": "Forms", "Meadow Metrics": "Analytics" };

export function normalize(p) {
  p.deliverables = p.deliverables || {};
  for (const k of DELIVERABLE_KEYS) if (!p.deliverables[k]) p.deliverables[k] = { done: false, at: null };
  if (!p.linkChecks) p.linkChecks = p.linkCheck ? [p.linkCheck] : [];
  if (!p.statsHistory) p.statsHistory = p.stats ? [p.stats] : [];
  if (p.followUpDate === undefined) p.followUpDate = null;
  if (p.contactName === undefined) p.contactName = "";
  if (p.notes === undefined) p.notes = "";
  if (!p.category) p.category = CATEGORY[p.sponsorName] || "Tools";
  if (!p.terms) p.terms = {};
  return p;
}
export function freshWorkspace() {
  return { placements: structuredClone(seedPlacements).map(normalize),
    prospects: structuredClone(seedProspects), bookings: structuredClone(seedBookings),
    links: structuredClone(seedLinks), settings: structuredClone(seedSettings) };
}
export function coerceWorkspace(parsed) {
  const base = freshWorkspace();
  if (!parsed || !Array.isArray(parsed.placements)) return base;
  return { placements: parsed.placements.map(normalize),
    prospects: parsed.prospects?.length ? parsed.prospects : base.prospects,
    bookings: parsed.bookings || [], links: parsed.links?.length ? parsed.links : base.links,
    settings: { ...base.settings, ...(parsed.settings || {}) } };
}
export const sortPlacements = (db) => [...db.placements].sort((a, b) => b.publishDate.localeCompare(a.publishDate));
export function createPlacementIn(db, input) {
  const slugBase = `${input.sponsorName}-${input.issueTitle}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "placement";
  let slug = slugBase, n = 2;
  while (db.placements.some((p) => p.publicSlug === slug)) slug = `${slugBase}-${n++}`;
  const placement = normalize({ id: `p-${Date.now().toString(36)}`, ...input, publicSlug: slug, demo: false,
    stats: null, statsHistory: [], linkCheck: null, linkChecks: [], screenshot: null,
    deliverables: {}, createdAt: new Date().toISOString() });
  db.placements.unshift(placement); return placement;
}
export function createProspectIn(db, input) {
  const p = { id: `pr-${Date.now().toString(36)}`, stage: "prospect", budgetCents: 0, audienceFit: 5,
    warmIntro: false, pastSponsor: false, launchWindow: false, lastTouch: null, nextAction: "First outreach", nextDate: null, ...input };
  db.prospects.unshift(p); return p;
}
export function createBookingIn(db, input) {
  const taken = db.placements.some((p) => p.publishDate === input.date && p.slotType === input.slotType && p.status !== "cancelled")
    || db.bookings.some((b) => b.date === input.date && b.slotType === input.slotType && b.status === "reserved");
  const b = { id: `bk-${Date.now().toString(36)}`, status: taken ? "waitlist" : "reserved", createdAt: new Date().toISOString(), ...input };
  db.bookings.unshift(b); return b;
}
export function createLinkIn(db, input) {
  let code = input.code.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "link";
  let base = code, n = 2;
  while (db.links.some((l) => l.code === code)) code = `${base}-${n++}`;
  const link = { code, destination: input.destination, sponsor: input.sponsor || "", clicks: [] };
  db.links.unshift(link); return link;
}
// Snapshot safe for share-by-link proof page: no notes/contact internals.
export function proofSnapshot(p, all) {
  const { notes, contactName, ...rest } = p;
  const strip = ({ notes, contactName, screenshot, ...x }) => x;
  return { placement: rest, all: all.map(strip) };
}
