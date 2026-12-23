// Public snapshot sync (proofs + tracked links) against the PostgREST
// Data API. Deliberately NOT upsert: INSERT ... ON CONFLICT DO UPDATE
// under RLS is the fragile path (arbiter + insert/update/select policies
// must all line up, and failures were silent). Explicit insert, then
// owner-scoped update on conflict, then anon readback verification, so
// every failure surfaces with the slug and backend error code.
import { publicSyncRows, proofSnapshot } from "./workspace.js";

const errText = (e) => (e ? `${e.code || "error"}: ${e.message || "backend error"}` : "unknown error");
const isConflict = (e) => e && (e.code === "23505" || /duplicate|conflict/i.test(e.message || ""));

async function writeRow(client, table, keyCol, row) {
  const ins = await client.from(table).insert(row);
  if (!ins.error) return { status: "inserted" };
  if (!isConflict(ins.error)) return { status: "failed", error: errText(ins.error) };
  const { owner_id, ...patch } = row;
  let q = client.from(table).update(patch).eq(keyCol, row[keyCol]);
  if (owner_id) q = q.eq("owner_id", owner_id);
  const upd = await q.select(keyCol);
  if (upd.error) return { status: "failed", error: errText(upd.error) };
  if (!upd.data?.length)
    return { status: "failed", error: "row exists but update matched 0 rows (owned by another account or RLS blocked)" };
  return { status: "updated" };
}

export async function verifyPublicProof(anon, slug) {
  if (!anon) return { verified: false, error: "no anon client" };
  const { data, error } = await anon.from("public_proofs").select("slug,data").eq("slug", slug).maybeSingle();
  if (error) return { verified: false, error: errText(error) };
  if (!data?.data?.placement) return { verified: false, error: "anon readback returned no snapshot" };
  if (data.data.placement.publicSlug !== slug)
    return { verified: false, error: `snapshot slug mismatch: stored ${data.data.placement.publicSlug}` };
  return { verified: true };
}

export async function syncPublic(client, db, { ownerId = null, anon = null } = {}) {
  const { proofs, links } = publicSyncRows(db);
  const results = { proofs: [], links: [], failures: [] };
  for (const row of proofs) {
    const full = ownerId ? { ...row, owner_id: ownerId } : row;
    const r = await writeRow(client, "public_proofs", "slug", full);
    const entry = { slug: row.slug, ...r, ok: r.status !== "failed" };
    if (r.status !== "failed" && anon) {
      const v = await verifyPublicProof(anon, row.slug);
      entry.verified = v.verified;
      if (!v.verified) { entry.ok = false; entry.status = "failed"; entry.error = `write ok but ${v.error}`; }
    }
    results.proofs.push(entry);
    if (entry.status === "failed") results.failures.push(`proof ${row.slug}: ${entry.error}`);
  }
  for (const row of links) {
    const full = ownerId ? { ...row, owner_id: ownerId } : row;
    const r = await writeRow(client, "public_links", "code", full);
    results.links.push({ code: row.code, ...r, ok: r.status !== "failed" });
    if (r.status === "failed") results.failures.push(`link ${row.code}: ${r.error}`);
  }
  results.ok = results.failures.length === 0;
  return results;
}

export async function syncOneProof(client, db, placement, { ownerId = null, anon = null } = {}) {
  if (placement.demo) return { slug: placement.publicSlug, status: "demo", verified: true, ok: true };
  const row = { slug: placement.publicSlug, data: proofSnapshot(placement, db.placements), updated_at: new Date().toISOString() };
  const full = ownerId ? { ...row, owner_id: ownerId } : row;
  const r = await writeRow(client, "public_proofs", "slug", full);
  const entry = { slug: row.slug, ...r, ok: r.status !== "failed" };
  if (entry.ok && anon) {
    const v = await verifyPublicProof(anon, row.slug);
    entry.verified = v.verified;
    if (!v.verified) { entry.ok = false; entry.status = "failed"; entry.error = `write ok but ${v.error}`; }
  }
  return entry;
}
