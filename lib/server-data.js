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
import { freshWorkspace, coerceWorkspace, proofSnapshot, publicSyncRows } from "./workspace.js";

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
    await syncPublic(client, seed);
    return { db: seed, user: session.user, mode: "backend", client, session };
  }
  const db = coerceWorkspace(data.data);
  await syncPublic(client, db).catch(() => {}); // heal missed snapshots; never block desk load
  return { db, user: session.user, mode: "backend", client, session };
}

async function syncPublic(client, db) {
  // Per-row upserts with errors surfaced: one colliding row must never
  // silently block a newly created placement's public proof snapshot.
  const { proofs, links } = publicSyncRows(db);
  const failures = [];
  for (const row of proofs) {
    const { error } = await client.from("public_proofs").upsert(row, { onConflict: "slug" });
    if (error) failures.push(`proof ${row.slug}: ${error.message || error.code}`);
  }
  for (const row of links) {
    const { error } = await client.from("public_links").upsert(row, { onConflict: "code" });
    if (error) failures.push(`link ${row.code}: ${error.message || error.code}`);
  }
  if (failures.length) throw new Error(`Public sync failed: ${failures.join("; ")}`);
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
  await syncPublic(ctx.client, ctx.db);
  return { result, db: ctx.db, user: ctx.user, mode: ctx.mode };
}

export async function requireApiUser() {
  if (!backendConfigured()) return { ok: true, user: null, mode: "local" };
  const session = await getSession();
  return session ? { ok: true, user: session.user, mode: "backend" } : { ok: false, user: null, mode: "backend" };
}

export async function loadPublicProof(slug) {
  if (backendConfigured()) {
    try {
      const { data } = await anonClient().from("public_proofs").select("slug,data").eq("slug", slug).maybeSingle();
      if (data?.data?.placement) return data.data;
    } catch {}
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
