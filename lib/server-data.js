// Server-side data layer. Production: Amplify Gen3 backend (Postgres +
// Better Auth + PostgREST Data API). Amplify injects AMPLIFY_BACKEND_URL and
// AMPLIFY_BACKEND_PUBLISHABLE_KEY on every deployment; publishable key is
// safe in browser code, RLS enforces access. No secret key exists/needed.
// Local dev/E2E without those env vars falls back to seeded local JSON.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { localDb, persistLocal } from "./store.js";
import { freshWorkspace, coerceWorkspace, proofSnapshot } from "./workspace.js";
import { syncPublic, syncOneProof } from "./public-sync.js";

export const backendConfigured = () =>
  Boolean(process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
const backendUrl = () => process.env.AMPLIFY_BACKEND_URL;
const publishableKey = () => process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
export const STORAGE_KEY = "partnerproof";

export async function getSession() {
  if (!backendConfigured()) return null;
  try {
    const auth = createServerAuth({
      baseUrl: `${backendUrl()}/auth`,
      publishableKey: publishableKey(),
      cookies: await cookies(),
      storageKey: STORAGE_KEY,
    });
    const { data } = await auth.getSession();
    return data.session || null;
  } catch { return null; }
}
function clientFor(session) {
  return createClient(backendUrl(), publishableKey(),
    session ? { webTokenProvider: () => session.access_token } : undefined);
}
export const anonClient = () => clientFor(null);

// Load workspace. protected=true redirects to /login when backend is live
// and nobody is signed in. Public pages get demo seed when signed out.
export async function loadWorkspace({ protected: isProtected = false, next = "/dashboard" } = {}) {
  if (!backendConfigured()) return { db: localDb, user: null, mode: "local" };
  const session = await getSession();
  if (!session) {
    if (isProtected) redirect(`/login?next=${encodeURIComponent(next)}`);
    return { db: freshWorkspace(), user: null, mode: "demo" };
  }
  const client = clientFor(session);
  const { data, error } = await client.from("workspaces").select("data,updated_at").maybeSingle();
  if (error) throw new Error(`Workspace load failed: ${error.message || error.code || "backend error"}`);
  if (!data) {
    // First sign-in: seed demo workspace so the desk is alive immediately.
    const seed = freshWorkspace();
    const ins = await client.from("workspaces").insert({ data: seed });
    if (ins.error) throw new Error(`Workspace seed failed: ${ins.error.message || ins.error.code}`);
    const syncStatus = await heal(client, seed, session.user.id);
    return { db: seed, user: session.user, mode: "backend", client, session, syncStatus };
  }
  const db = coerceWorkspace(data.data);
  // Heal missed snapshots on every signed-in load (dashboard + detail),
  // but surface failures in the UI and server log instead of swallowing.
  const syncStatus = await heal(client, db, session.user.id);
  return { db, user: session.user, mode: "backend", client, session, syncStatus };
}

async function heal(client, db, ownerId) {
  try {
    const status = await syncPublic(client, db, { ownerId, anon: anonClient() });
    if (!status.ok) console.error(`[partnerproof] public sync heal failed: ${status.failures.join("; ")}`);
    return status;
  } catch (e) {
    console.error(`[partnerproof] public sync heal error: ${e.message || e}`);
    return { ok: false, proofs: [], links: [], failures: [String(e.message || e)] };
  }
}

// Mutate workspace with a function, persist whole document (solo operator;
// RLS own-row only), then refresh public proof/link snapshots.
export async function mutateWorkspace(fn, { next = "/dashboard" } = {}) {
  const ctx = await loadWorkspace({ protected: true, next });
  const result = fn(ctx.db);
  if (ctx.mode === "local") { persistLocal(); return { result, db: ctx.db, user: ctx.user, mode: ctx.mode }; }
  const { error } = await ctx.client.from("workspaces")
    .update({ data: ctx.db, updated_at: new Date().toISOString() })
    .eq("owner_id", ctx.user.id);
  if (error) throw new Error(`Workspace save failed: ${error.message || error.code}`);
  const syncStatus = await syncPublic(ctx.client, ctx.db, { ownerId: ctx.user.id, anon: anonClient() });
  if (!syncStatus.ok) {
    console.error(`[partnerproof] public sync after save failed: ${syncStatus.failures.join("; ")}`);
    throw new Error(`Saved, but public proof sync failed: ${syncStatus.failures.join("; ")}`);
  }
  return { result, db: ctx.db, user: ctx.user, mode: ctx.mode, syncStatus };
}

// Explicit per-placement sync for the detail-page button: writes the
// snapshot, then verifies an anonymous read (what the sponsor sees).
export async function syncProofForPlacement(id) {
  const ctx = await loadWorkspace({ protected: true });
  const p = ctx.db.placements.find((x) => x.id === id);
  if (!p) return null;
  if (ctx.mode === "local")
    return { slug: p.publicSlug, status: "local", verified: true, ok: true, url: `/proof/${p.publicSlug}` };
  const entry = await syncOneProof(ctx.client, ctx.db, p, { ownerId: ctx.user.id, anon: anonClient() });
  if (!entry.ok) console.error(`[partnerproof] explicit proof sync failed: ${entry.slug}: ${entry.error}`);
  return { ...entry, url: `/proof/${p.publicSlug}` };
}

export async function requireApiUser() {
  if (!backendConfigured()) return { ok: true, user: null, mode: "local" };
  const session = await getSession();
  return session ? { ok: true, user: session.user, mode: "backend" } : { ok: false, user: null, mode: "backend" };
}

export async function loadPublicProof(slug) {
  if (backendConfigured()) {
    try {
      const { data, error } = await anonClient().from("public_proofs").select("slug,data").eq("slug", slug).maybeSingle();
      if (error) console.error(`[partnerproof] public proof lookup failed: ${slug}: ${error.code || ""} ${error.message || ""}`);
      else if (!data) console.error(`[partnerproof] public proof missing snapshot: ${slug}`);
      if (data?.data?.placement) return data.data;
    } catch (e) { console.error(`[partnerproof] public proof lookup error: ${slug}: ${e.message || e}`); }
  }
  const db = backendConfigured() ? freshWorkspace() : localDb;
  const p = db.placements.find((x) => x.publicSlug === slug);
  return p ? proofSnapshot(p, db.placements) : null;
}

export async function submitPublicBooking(booking) {
  if (!backendConfigured()) return null;
  const { error } = await anonClient().from("public_bookings").insert({ data: booking });
  if (error) throw new Error(`Booking failed: ${error.message || error.code}`);
  return { ...booking, status: "received" };
}

export async function resolvePublicLink(code) {
  if (!backendConfigured()) return null;
  try {
    const { data } = await anonClient().rpc("record_public_click", { link_code: code });
    return typeof data === "string" ? data : null;
  } catch { return null; }
}
