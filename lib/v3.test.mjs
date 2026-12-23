import { test } from "node:test";
import assert from "node:assert/strict";
import { fitScore, negotiate, buildUtm, invoiceFor, agreementSummary, audienceInsights, outreachDraft } from "./v3.js";
import { seedPlacements } from "./seed.js";
import { seedSettings } from "./seed3.js";

test("fit score rewards fit, budget, warm intro", () => {
  const hi = fitScore({ audienceFit: 9, budgetCents: 15000, warmIntro: true, pastSponsor: false, launchWindow: true });
  const lo = fitScore({ audienceFit: 3, budgetCents: 0, warmIntro: false, pastSponsor: false, launchWindow: false });
  assert.ok(hi.score >= 85 && lo.score < 20 && hi.why.length >= 3);
});
test("negotiation floor, counters, bundles", () => {
  const r = negotiate({ rateCents: 5000, offerCents: 3500 });
  assert.equal(r.floorCents, 3500); assert.equal(r.verdict, "counter");
  assert.equal(r.bundles[1].totalCents, 12750); assert.equal(r.bundles[2].discountPct, 25);
  assert.equal(negotiate({ rateCents: 5000, offerCents: 2000 }).verdict, "walk-away zone");
  assert.equal(negotiate({ rateCents: 5000, offerCents: 5000 }).verdict, "accept");
  assert.ok(r.counters.every((c) => c.priceCents >= r.floorCents));
});
test("utm builder cleans and rejects unsafe", () => {
  const ok = buildUtm({ destination: "https://example.com/x", campaign: "Jan Launch!", content: "Spot Light" });
  assert.ok(ok.ok && ok.url.includes("utm_campaign=jan-launch") && ok.url.includes("utm_source=newsletter"));
  assert.equal(buildUtm({ destination: "javascript:alert(1)" }).ok, false);
  assert.equal(buildUtm({ destination: "not a url" }).ok, false);
});
test("invoice and agreement carry real placement data", () => {
  const p = { ...seedPlacements[0], terms: {} };
  const inv = invoiceFor(p, seedSettings);
  assert.ok(inv.number.startsWith("PP-20261219-") && inv.totalCents === 5000);
  const ag = agreementSummary(p, { payment: true }, seedSettings);
  assert.ok(ag.includes("[x] Payment terms") && ag.includes("Northwind"));
});
test("audience insights from seed", () => {
  const a = audienceInsights(seedPlacements.map((p) => ({ ...p, category: "Tools" })));
  assert.ok(a.trend.length >= 4 && a.avgOpen > 30 && a.bestSlot && a.growthPct > 0);
});
test("outreach drafts use settings, no placeholders", () => {
  const d = outreachDraft({ contactName: "Maya", company: "Loopwire", fitNote: "exact fit" }, seedSettings);
  assert.ok(d.includes("Maya") && d.includes("9,400") && !d.includes("{"));
});
