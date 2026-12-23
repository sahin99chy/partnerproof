import test from "node:test";
import assert from "node:assert/strict";
import { freshWorkspace, coerceWorkspace, createPlacementIn, proofSnapshot } from "./workspace.js";
test("seed workspace + coerce roundtrip", () => {
  const db = freshWorkspace();
  assert.equal(db.placements.length, 7);
  assert.equal(coerceWorkspace(JSON.parse(JSON.stringify(db))).placements.length, 7);
  assert.equal(coerceWorkspace(null).placements.length, 7);
});
test("create placement slug unique", () => {
  const db = freshWorkspace();
  const a = createPlacementIn(db, { sponsorName: "Acme", issueTitle: "Launch", slotType: "Top placement", publishDate: "2027-01-01", liveUrl: "https://example.com", destinationUrl: "https://example.com/a", priceCents: 10000 });
  const b = createPlacementIn(db, { sponsorName: "Acme", issueTitle: "Launch", slotType: "Top placement", publishDate: "2027-01-02", liveUrl: "https://example.com", destinationUrl: "https://example.com/a", priceCents: 10000 });
  assert.notEqual(a.publicSlug, b.publicSlug);
});
test("proof snapshot strips notes/contact", () => {
  const db = freshWorkspace();
  const snap = proofSnapshot(db.placements[0], db.placements);
  assert.equal(snap.placement.notes, undefined);
  assert.equal(snap.placement.contactName, undefined);
  assert.equal(snap.all.length, 7);
});
