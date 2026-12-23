import test from "node:test";
import assert from "node:assert/strict";
import { freshWorkspace, createPlacementIn } from "./workspace.js";
import { syncPublic, syncOneProof, verifyPublicProof } from "./public-sync.js";

// Minimal PostgREST-chain fake with RLS-like behaviour: insert conflicts
// on existing PK, update only matches rows owned by the caller.
function fakeBackend({ ownerId = "user-1", insertError = null, anonBlind = false } = {}) {
  const tables = { public_proofs: new Map(), public_links: new Map() };
  const client = (asOwner) => ({
    from(table) {
      const t = tables[table];
      const keyCol = table === "public_proofs" ? "slug" : "code";
      return {
        async insert(row) {
          if (insertError) return { error: insertError };
          if (t.has(row[keyCol])) return { error: { code: "23505", message: "duplicate key value violates unique constraint" } };
          t.set(row[keyCol], { ...row });
          return { error: null };
        },
        update(patch) {
          const filters = {};
          const q = {
            eq(col, val) { filters[col] = val; return q; },
            async select() {
              const row = t.get(filters[keyCol]);
              if (!row || (filters.owner_id && row.owner_id !== filters.owner_id)) return { data: [], error: null };
              Object.assign(row, patch);
              return { data: [{ [keyCol]: row[keyCol] }], error: null };
            },
          };
          return q;
        },
        select() {
          const filters = {};
          const q = {
            eq(col, val) { filters[col] = val; return q; },
            async maybeSingle() {
              if (anonBlind && !asOwner) return { data: null, error: null };
              const row = t.get(filters[keyCol]);
              return { data: row ? { slug: row.slug, data: row.data } : null, error: null };
            },
          };
          return q;
        },
      };
    },
  });
  return { tables, authed: client(true), anon: client(false), ownerId };
}

function dbWithPlacement() {
  const db = freshWorkspace();
  const p = createPlacementIn(db, { sponsorName: "Persistence Test Sponsor (fictional)", issueTitle: "Persistence Test Issue (fictional)", slotType: "Mid placement", publishDate: "2027-01-20", status: "booked", liveUrl: "https://example.com/issue", destinationUrl: "https://example.com/a", priceCents: 5000 });
  return { db, p };
}

test("existing placement missing snapshot: heal inserts and anon verifies", async () => {
  const { db, p } = dbWithPlacement();
  const be = fakeBackend();
  const r = await syncPublic(be.authed, db, { ownerId: be.ownerId, anon: be.anon });
  assert.equal(r.ok, true, JSON.stringify(r.failures));
  assert.equal(r.proofs[0].slug, p.publicSlug);
  assert.equal(r.proofs[0].status, "inserted");
  assert.equal(r.proofs[0].ok, true, "detail UI reads entry.ok for status line");
  assert.equal(r.proofs[0].verified, true);
  assert.equal(be.tables.public_proofs.get(p.publicSlug).owner_id, "user-1");
});

test("second heal updates own row instead of failing on conflict", async () => {
  const { db, p } = dbWithPlacement();
  const be = fakeBackend();
  await syncPublic(be.authed, db, { ownerId: be.ownerId, anon: be.anon });
  p.status = "published";
  const r = await syncOneProof(be.authed, db, p, { ownerId: be.ownerId, anon: be.anon });
  assert.equal(r.ok, true);
  assert.equal(r.status, "updated");
  assert.equal(be.tables.public_proofs.get(p.publicSlug).data.placement.status, "published");
});

test("RLS insert error is surfaced, not swallowed", async () => {
  const { db } = dbWithPlacement();
  const be = fakeBackend({ insertError: { code: "42501", message: "new row violates row-level security policy" } });
  const r = await syncPublic(be.authed, db, { ownerId: be.ownerId, anon: be.anon });
  assert.equal(r.ok, false);
  assert.match(r.failures[0], /42501/);
});

test("write ok but anon cannot read: reported failed", async () => {
  const { db, p } = dbWithPlacement();
  const be = fakeBackend({ anonBlind: true });
  const r = await syncOneProof(be.authed, db, p, { ownerId: be.ownerId, anon: be.anon });
  assert.equal(r.ok, false);
  assert.match(r.error, /anon readback/);
  const v = await verifyPublicProof(be.anon, p.publicSlug);
  assert.equal(v.verified, false);
});

test("slug owned by another account: update matches 0 rows, surfaced", async () => {
  const { db, p } = dbWithPlacement();
  const be = fakeBackend();
  be.tables.public_proofs.set(p.publicSlug, { slug: p.publicSlug, owner_id: "someone-else", data: {} });
  const r = await syncOneProof(be.authed, db, p, { ownerId: be.ownerId, anon: be.anon });
  assert.equal(r.ok, false);
  assert.match(r.error, /0 rows/);
});
