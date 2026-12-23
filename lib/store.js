import fs from "node:fs";
import path from "node:path";
import { seedPlacements } from "./seed.js";
import { seedSettings, seedProspects, seedLinks, seedBookings } from "./seed3.js";
export { money, moneyExact, derivedStats, daysOverdue } from "./format.js";

// Local store v3: placements + CRM prospects + bookings + tracked links
// + settings/onboarding. Deploy step swaps in Amplify backend Postgres.
const dataFile = path.join(process.cwd(), "data", "db.json");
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
function fresh() {
  return { placements: structuredClone(seedPlacements).map(normalize),
    prospects: structuredClone(seedProspects), bookings: structuredClone(seedBookings),
    links: structuredClone(seedLinks), settings: structuredClone(seedSettings) };
}
function load() {
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile, "utf8"));
    if (Array.isArray(parsed.placements) && parsed.placements.length && [2, 3].includes(parsed.version)) {
      const base = fresh();
      return { placements: parsed.placements.map(normalize),
        prospects: parsed.prospects?.length ? parsed.prospects : base.prospects,
        bookings: parsed.bookings || [], links: parsed.links?.length ? parsed.links : base.links,
        settings: { ...base.settings, ...(parsed.settings || {}) } };
    }
  } catch {}
  return fresh();
}
if (!globalThis.__partnerproof3) globalThis.__partnerproof3 = load();
const db = globalThis.__partnerproof3;
function persist() {
  try {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify({ version: 3, ...db }, null, 2));
  } catch {}
}
export function listPlacements() { return [...db.placements].sort((a, b) => b.publishDate.localeCompare(a.publishDate)); }
export function getPlacement(id) { return db.placements.find((p) => p.id === id) || null; }
export function getBySlug(slug) { return db.placements.find((p) => p.publicSlug === slug) || null; }
export function createPlacement(input) {
  const slugBase = `${input.sponsorName}-${input.issueTitle}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "placement";
  let slug = slugBase, n = 2;
  while (getBySlug(slug)) slug = `${slugBase}-${n++}`;
  const placement = normalize({ id: `p-${Date.now().toString(36)}`, ...input, publicSlug: slug, demo: false,
    stats: null, statsHistory: [], linkCheck: null, linkChecks: [], screenshot: null,
    deliverables: {}, createdAt: new Date().toISOString() });
  db.placements.unshift(placement); persist(); return placement;
}
export function updatePlacement(id, patch) {
  const p = getPlacement(id); if (!p) return null;
  Object.assign(p, patch); normalize(p); persist(); return p;
}
// v3 collections
export const getSettings = () => db.settings;
export function updateSettings(patch) {
  db.settings = { ...db.settings, ...patch, rates: { ...db.settings.rates, ...(patch.rates || {}) },
    onboarding: { ...db.settings.onboarding, ...(patch.onboarding || {}) } };
  persist(); return db.settings;
}
export const listProspects = () => [...db.prospects];
export function createProspect(input) {
  const p = { id: `pr-${Date.now().toString(36)}`, stage: "prospect", budgetCents: 0, audienceFit: 5,
    warmIntro: false, pastSponsor: false, launchWindow: false, lastTouch: null, nextAction: "First outreach", nextDate: null, ...input };
  db.prospects.unshift(p); persist(); return p;
}
export function updateProspect(id, patch) {
  const p = db.prospects.find((x) => x.id === id); if (!p) return null;
  Object.assign(p, patch); persist(); return p;
}
export const listBookings = () => [...db.bookings];
export function createBooking(input) {
  const taken = db.placements.some((p) => p.publishDate === input.date && p.slotType === input.slotType && p.status !== "cancelled")
    || db.bookings.some((b) => b.date === input.date && b.slotType === input.slotType && b.status === "reserved");
  const b = { id: `bk-${Date.now().toString(36)}`, status: taken ? "waitlist" : "reserved", createdAt: new Date().toISOString(), ...input };
  db.bookings.unshift(b); persist(); return b;
}
export const listLinks = () => [...db.links];
export function createLink(input) {
  let code = input.code.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "link";
  let base = code, n = 2;
  while (db.links.some((l) => l.code === code)) code = `${base}-${n++}`;
  const link = { code, destination: input.destination, sponsor: input.sponsor || "", clicks: [] };
  db.links.unshift(link); persist(); return link;
}
export function recordClick(code) {
  const l = db.links.find((x) => x.code === code); if (!l) return null;
  l.clicks.push({ at: new Date().toISOString() }); persist(); return l;
}
