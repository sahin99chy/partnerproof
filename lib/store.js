// Local fallback store (dev/E2E, no Amplify backend env). Production uses
// lib/server-data.js -> Amplify Postgres workspace document.
import fs from "node:fs";
import path from "node:path";
import { freshWorkspace, coerceWorkspace, normalize, sortPlacements,
  createPlacementIn, createProspectIn, createBookingIn, createLinkIn } from "./workspace.js";
export { money, moneyExact, derivedStats, daysOverdue } from "./format.js";
export { normalize };
const dataFile = path.join(process.cwd(), "data", "db.json");
function load() {
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile, "utf8"));
    if (Array.isArray(parsed.placements) && parsed.placements.length && [2, 3].includes(parsed.version))
      return coerceWorkspace(parsed);
  } catch {}
  return freshWorkspace();
}
if (!globalThis.__partnerproof3) globalThis.__partnerproof3 = load();
export const localDb = globalThis.__partnerproof3;
export function persistLocal() {
  try { fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify({ version: 3, ...localDb }, null, 2)); } catch {}
}
export function listPlacements() { return sortPlacements(localDb); }
export function getPlacement(id) { return localDb.placements.find((p) => p.id === id) || null; }
export function getBySlug(slug) { return localDb.placements.find((p) => p.publicSlug === slug) || null; }
export function createPlacement(input) { const p = createPlacementIn(localDb, input); persistLocal(); return p; }
export function updatePlacement(id, patch) { const p = getPlacement(id); if (!p) return null;
  Object.assign(p, patch); normalize(p); persistLocal(); return p; }
export const getSettings = () => localDb.settings;
export function updateSettings(patch) {
  localDb.settings = { ...localDb.settings, ...patch, rates: { ...localDb.settings.rates, ...(patch.rates || {}) },
    onboarding: { ...localDb.settings.onboarding, ...(patch.onboarding || {}) } };
  persistLocal(); return localDb.settings; }
export const listProspects = () => [...localDb.prospects];
export function createProspect(input) { const p = createProspectIn(localDb, input); persistLocal(); return p; }
export function updateProspect(id, patch) { const p = localDb.prospects.find((x) => x.id === id); if (!p) return null;
  Object.assign(p, patch); persistLocal(); return p; }
export const listBookings = () => [...localDb.bookings];
export function createBooking(input) { const b = createBookingIn(localDb, input); persistLocal(); return b; }
export const listLinks = () => [...localDb.links];
export function createLink(input) { const l = createLinkIn(localDb, input); persistLocal(); return l; }
export function recordClick(code) { const l = localDb.links.find((x) => x.code === code); if (!l) return null;
  l.clicks.push({ at: new Date().toISOString() }); persistLocal(); return l; }
