import { test } from "node:test";
import assert from "node:assert/strict";
import { seedPlacements } from "./seed.js";
import {
  deliverableProgress, riskFlags, moneySummary, performance, benchmarks,
  pricingHelper, inventoryCalendar, conflicts, nextAvailableSlot,
  renewalSignals, evidenceTimeline, chaseSequence,
} from "./insights.js";
import { evidenceReportMarkdown } from "./report.js";

const now = new Date("2026-12-23T12:00:00");
const byId = (id) => seedPlacements.find((p) => p.id === id);

test("seed tells the operator story: conflict, overdue, booked future", () => {
  assert.equal(seedPlacements.length, 7);
  assert.equal(conflicts(seedPlacements).length, 1);
  assert.equal(conflicts(seedPlacements)[0].slotType, "Mid-issue Spotlight");
});

test("deliverable progress and risk flags catch the Fernway leak", () => {
  const fernway = byId("demo-fernway");
  assert.equal(deliverableProgress(fernway).done, 4);
  const flags = riskFlags(fernway, now).map((f) => f.text).join(" ");
  assert.match(flags, /proof page never sent/);
  assert.match(flags, /overdue/);
  const atlas = riskFlags(byId("demo-atlas"), now).map((f) => f.text).join(" ");
  assert.match(atlas, /banner is still missing/);
});

test("money summary: booked, collected, overdue, aging, forecast", () => {
  const m = moneySummary(seedPlacements, now);
  assert.equal(m.bookedCents, 62000);
  assert.equal(m.collectedCents, 40000);
  assert.equal(m.overdueCents, 5000);
  assert.equal(m.aging.length, 4);
  assert.equal(m.forecast.length, 6);
  assert.ok(m.forecast30Cents >= 17000);
});

test("performance and benchmarks exclude self, honest maths", () => {
  const perf = performance(byId("demo-northwind"));
  assert.ok(Math.abs(perf.costPerClick - 50 / 57) < 0.001);
  assert.ok(perf.roiAtClickValue(3) > 3);
  const bench = benchmarks(seedPlacements, "demo-northwind");
  assert.equal(bench.count, 3);
  assert.ok(bench.openRate > 30 && bench.openRate < 36);
});

test("pricing helper: range, reasoning, underpriced verdict", () => {
  const r = pricingHelper({ recipients: 9400, openRate: 34, clickRate: 1.8, slotType: "Mid-issue Spotlight", currentPrice: 50 });
  assert.ok(r.suggested.low < r.suggested.mid && r.suggested.mid <= r.suggested.high);
  assert.equal(r.expectedOpens, 3196);
  assert.ok(r.reasoning.length >= 4);
  const cheap = pricingHelper({ recipients: 50000, openRate: 40, clickRate: 3, slotType: "Dedicated issue", currentPrice: 50 });
  assert.equal(cheap.verdict.label, "Priced under");
  const dear = pricingHelper({ recipients: 1000, openRate: 20, clickRate: 1, slotType: "Footer placement", currentPrice: 500 });
  assert.equal(dear.verdict.label, "Priced over");
});

test("inventory calendar marks conflict and availability", () => {
  const cal = inventoryCalendar(seedPlacements, now, 6);
  assert.equal(cal.length, 6);
  assert.ok(cal.some((w) => w.conflictCount > 0));
  assert.ok(cal.every((w) => w.slots.length === 4));
  const next = nextAvailableSlot(seedPlacements, "Footer placement", now);
  assert.ok(next && next.slotType === "Footer placement");
});

test("renewal signals score paid winner above overdue footer", () => {
  const north = renewalSignals(byId("demo-northwind"), seedPlacements, now);
  const fern = renewalSignals(byId("demo-fernway"), seedPlacements, now);
  assert.ok(north.score > fern.score, `${north.score} > ${fern.score}`);
  assert.ok(north.signals.length >= 3);
});

test("evidence timeline is chronological and complete", () => {
  const events = evidenceTimeline(byId("demo-northwind"));
  assert.ok(events.length >= 10);
  const times = events.map((e) => String(e.at));
  assert.deepEqual(times, [...times].sort());
  assert.ok(events.some((e) => e.kind === "check"));
  assert.ok(events.some((e) => e.kind === "stats"));
});

test("chase sequence has five dated steps", () => {
  const seq = chaseSequence(byId("demo-fernway"), now);
  assert.equal(seq.length, 5);
  assert.equal(seq[1].date, "2026-12-19");
  assert.equal(seq[4].label, "Final notice");
});

test("evidence report markdown carries hash and honest labels", () => {
  const md = evidenceReportMarkdown(byId("demo-northwind"));
  assert.match(md, /SHA-256/);
  assert.match(md, /self-reported/i);
  assert.match(md, /Deliverables/);
});
