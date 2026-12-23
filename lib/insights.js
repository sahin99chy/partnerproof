// Operator intelligence: deliverables, money, benchmarks, pricing, renewal,
// inventory calendar, evidence timeline. Pure functions, deterministic,
// no AI service. All audience numbers stay labelled self-reported upstream.
import { derivedStats, daysOverdue, daysUntil, SLOT_TYPES } from "./format.js";

export const DELIVERABLES = [
  { key: "copyReceived", label: "Sponsor copy received", phase: "Before publish" },
  { key: "bannerReceived", label: "Banner / creative received", phase: "Before publish" },
  { key: "utmLink", label: "Tracked destination link (UTM) set", phase: "Before publish" },
  { key: "published", label: "Issue published with placement", phase: "Publish" },
  { key: "proofSent", label: "Proof page sent to sponsor", phase: "After publish" },
  { key: "invoiceSent", label: "Invoice sent", phase: "Money" },
  { key: "paymentReceived", label: "Payment received", phase: "Money" },
  { key: "renewalAsked", label: "Renewal asked", phase: "Renewal" },
];

export function deliverableState(p) {
  const d = p.deliverables || {};
  return DELIVERABLES.map((item) => ({ ...item, done: Boolean(d[item.key]?.done), at: d[item.key]?.at || null }));
}
export function deliverableProgress(p) {
  const items = deliverableState(p);
  const done = items.filter((i) => i.done).length;
  return { done, total: items.length, percent: Math.round((done / items.length) * 100), items };
}

// Risk flags an operator actually loses money or trust over.
export function riskFlags(p, now = new Date()) {
  const flags = [];
  const d = p.deliverables || {};
  const untilPublish = daysUntil(p.publishDate, now);
  const overdue = daysOverdue(p, now);
  if (untilPublish !== null && untilPublish >= 0 && untilPublish <= 7) {
    if (!d.copyReceived?.done) flags.push({ level: "high", text: `Publishes in ${untilPublish} day${untilPublish === 1 ? "" : "s"} and sponsor copy is still missing` });
    if (!d.bannerReceived?.done) flags.push({ level: "medium", text: `Publishes in ${untilPublish} day${untilPublish === 1 ? "" : "s"} and banner is still missing` });
    if (!d.utmLink?.done) flags.push({ level: "medium", text: "Tracked destination link not set before publish" });
  }
  if (untilPublish !== null && untilPublish < 0 && !d.proofSent?.done)
    flags.push({ level: "high", text: "Published but proof page never sent to sponsor" });
  if (untilPublish !== null && untilPublish < -2 && !p.stats)
    flags.push({ level: "medium", text: "No stats recorded more than 2 days after publish" });
  if (untilPublish !== null && untilPublish < 0 && !p.linkCheck)
    flags.push({ level: "medium", text: "Live link never verified after publish" });
  if (p.paymentStatus !== "paid" && !d.invoiceSent?.done && untilPublish !== null && untilPublish < 0)
    flags.push({ level: "high", text: "Published, unpaid, and no invoice sent" });
  if (overdue > 0) flags.push({ level: overdue >= 7 ? "high" : "medium", text: `Payment ${overdue} day${overdue === 1 ? "" : "s"} overdue` });
  if (p.paymentStatus === "paid" && !d.renewalAsked?.done && untilPublish !== null && untilPublish < -3)
    flags.push({ level: "low", text: "Paid and happy window open: renewal not asked yet" });
  const follow = daysUntil(p.followUpDate, now);
  if (follow !== null && follow < 0) flags.push({ level: "medium", text: `Follow-up was due ${Math.abs(follow)} day${follow === -1 ? "" : "s"} ago` });
  return flags;
}

export function moneySummary(placements, now = new Date()) {
  const sum = (list) => list.reduce((a, p) => a + p.priceCents, 0);
  const paid = placements.filter((p) => p.paymentStatus === "paid");
  const outstanding = placements.filter((p) => p.paymentStatus !== "paid");
  const overdueList = outstanding.filter((p) => daysOverdue(p, now) > 0);
  const in30 = placements.filter((p) => {
    const d = daysUntil(p.publishDate, now);
    return d !== null && d >= 0 && d <= 30;
  });
  const aging = [
    { label: "Not yet due", list: outstanding.filter((p) => daysOverdue(p, now) === 0) },
    { label: "1 to 7 days overdue", list: outstanding.filter((p) => { const d = daysOverdue(p, now); return d >= 1 && d <= 7; }) },
    { label: "8 to 14 days overdue", list: outstanding.filter((p) => { const d = daysOverdue(p, now); return d >= 8 && d <= 14; }) },
    { label: "15+ days overdue", list: outstanding.filter((p) => daysOverdue(p, now) >= 15) },
  ].map((b) => ({ label: b.label, count: b.list.length, cents: sum(b.list) }));
  // Weekly forecast: next 6 weeks of booked publish value + outstanding due.
  const forecast = [];
  for (let w = 0; w < 6; w++) {
    const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() + w * 7);
    const end = new Date(start); end.setDate(end.getDate() + 7);
    const bookedCents = placements.filter((p) => { const t = new Date(`${p.publishDate}T00:00:00`); return t >= start && t < end; }).reduce((a, p) => a + p.priceCents, 0);
    forecast.push({ label: start.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), cents: bookedCents });
  }
  return {
    bookedCents: sum(placements), collectedCents: sum(paid), outstandingCents: sum(outstanding),
    overdueCents: sum(overdueList), overdueCount: overdueList.length,
    forecast30Cents: sum(in30), forecast30Count: in30.length,
    collectionRate: placements.length ? Math.round((paid.length / placements.length) * 100) : 0,
    aging, forecast,
  };
}

export function performance(p) {
  const s = derivedStats(p);
  if (!s) return null;
  const price = p.priceCents / 100;
  return {
    ...s,
    costPerClick: s.sponsorClicks ? price / s.sponsorClicks : null,
    costPerOpen: s.opens ? price / s.opens : null,
    cpm: s.recipients ? price / (s.recipients / 1000) : null,
    // Honest estimate only: value of a sponsor click is an assumption, stated.
    roiAtClickValue: (clickValue) => (price ? (s.sponsorClicks * clickValue) / price : null),
  };
}

export function benchmarks(placements, excludeId = null) {
  const rows = placements.filter((p) => p.id !== excludeId && p.stats).map((p) => ({ p, perf: performance(p) })).filter((r) => r.perf);
  if (!rows.length) return null;
  const avg = (fn) => rows.reduce((a, r) => a + (fn(r.perf) || 0), 0) / rows.length;
  return {
    count: rows.length,
    openRate: avg((x) => x.openRate), clickRate: avg((x) => x.clickRate),
    costPerClick: avg((x) => x.costPerClick), costPerOpen: avg((x) => x.costPerOpen),
    recipients: avg((x) => x.recipients), opens: avg((x) => x.opens), clicks: avg((x) => x.sponsorClicks),
    rows: rows.map((r) => ({ id: r.p.id, sponsorName: r.p.sponsorName, publishDate: r.p.publishDate, slotType: r.p.slotType, openRate: r.perf.openRate, clickRate: r.perf.clickRate, clicks: r.perf.sponsorClicks, costPerClick: r.perf.costPerClick })),
  };
}

const SLOT_CPM = { "Dedicated issue": [28, 45], "Top placement": [20, 32], "Mid-issue Spotlight": [14, 24], "Footer placement": [8, 15] };
const SLOT_CLICK_MULT = { "Dedicated issue": 2.2, "Top placement": 1.5, "Mid-issue Spotlight": 1, "Footer placement": 0.55 };

// Suggested price from audience maths, with the reasoning exposed.
export function pricingHelper({ recipients, openRate, clickRate, slotType, currentPrice }) {
  const r = Math.max(0, Number(recipients) || 0);
  const or = Math.min(100, Math.max(0, Number(openRate) || 0));
  const cr = Math.min(100, Math.max(0, Number(clickRate) || 0));
  const expectedOpens = Math.round(r * or / 100);
  const expectedClicks = Math.round(expectedOpens * cr / 100 * (SLOT_CLICK_MULT[slotType] ?? 1));
  const [cpmLow, cpmHigh] = SLOT_CPM[slotType] || SLOT_CPM["Mid-issue Spotlight"];
  const cpmRange = [r / 1000 * cpmLow, r / 1000 * cpmHigh];
  const clickRange = [expectedClicks * 0.8, expectedClicks * 1.6]; // $0.80-$1.60 per sponsor click
  const low = Math.max(cpmRange[0], clickRange[0]);
  const high = Math.max(cpmRange[1], clickRange[1], low * 1.15);
  const mid = (low + high) / 2;
  const round5 = (v) => Math.max(5, Math.round(v / 5) * 5);
  const suggested = { low: round5(low), high: round5(high), mid: round5(mid) };
  let verdict = null;
  if (currentPrice > 0) {
    if (currentPrice < suggested.low * 0.85) verdict = { label: "Priced under", text: `Current price is below the suggested floor. You are likely leaving money on the table for this audience.` };
    else if (currentPrice > suggested.high * 1.15) verdict = { label: "Priced over", text: `Current price is above the suggested ceiling. Expect pushback unless clicks beat the estimate.` };
    else verdict = { label: "Fairly priced", text: `Current price sits inside the suggested range for this slot and audience.` };
  }
  return {
    expectedOpens, expectedClicks, suggested, verdict,
    reasoning: [
      `${r.toLocaleString()} recipients at ${or}% opens gives about ${expectedOpens.toLocaleString()} opens.`,
      `${cr}% of opens clicking, adjusted for a ${slotType}, gives about ${expectedClicks} sponsor clicks.`,
      `Audience value: $${cpmLow} to $${cpmHigh} CPM for this slot suggests $${Math.round(cpmRange[0])} to $${Math.round(cpmRange[1])}.`,
      `Click value: $0.80 to $1.60 per sponsor click suggests $${Math.round(clickRange[0])} to $${Math.round(clickRange[1])}.`,
      `Suggested range takes the stronger of the two, rounded to the nearest $5.`,
    ],
  };
}

// Next 6 weekly inventory windows. One issue per week, four slots per issue.
export function inventoryCalendar(placements, now = new Date(), weeks = 6) {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  // Anchor weeks on the next publish weekday seen, else today.
  const out = [];
  for (let w = 0; w < weeks; w++) {
    const weekStart = new Date(start); weekStart.setDate(weekStart.getDate() + w * 7);
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);
    const inWeek = placements.filter((p) => { const t = new Date(`${p.publishDate}T00:00:00`); return t >= weekStart && t < weekEnd; });
    const slots = SLOT_TYPES.map((slotType) => {
      const booked = inWeek.filter((p) => p.slotType === slotType);
      return { slotType, booked, conflict: booked.length > 1, available: booked.length === 0 };
    });
    out.push({
      label: weekStart.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      weekStart: weekStart.toISOString().slice(0, 10),
      slots, bookedCount: inWeek.length,
      availableCount: slots.filter((s) => s.available).length,
      conflictCount: slots.filter((s) => s.conflict).length,
    });
  }
  return out;
}
export function conflicts(placements) {
  const seen = new Map();
  for (const p of placements) {
    const key = `${p.publishDate}|${p.slotType}`;
    if (!seen.has(key)) seen.set(key, []);
    seen.get(key).push(p);
  }
  return [...seen.entries()].filter(([, list]) => list.length > 1)
    .map(([key, list]) => ({ date: key.split("|")[0], slotType: key.split("|")[1], list }));
}
export function nextAvailableSlot(placements, slotType, now = new Date()) {
  const cal = inventoryCalendar(placements, now, 8);
  for (const week of cal) {
    const slot = week.slots.find((s) => s.slotType === slotType);
    if (slot?.available) return { weekLabel: week.label, weekStart: week.weekStart, slotType };
  }
  return null;
}

export function renewalSignals(p, placements, now = new Date()) {
  const perf = performance(p);
  const bench = benchmarks(placements, p.id);
  const signals = [];
  let score = 35;
  if (perf && bench) {
    const ratio = bench.clickRate ? perf.clickRate / bench.clickRate : 1;
    if (ratio >= 1.15) { score += 25; signals.push({ good: true, text: `Click rate ${Math.round((ratio - 1) * 100)}% above your average placement` }); }
    else if (ratio >= 0.85) { score += 12; signals.push({ good: true, text: "Click rate in line with your average placement" }); }
    else { score -= 10; signals.push({ good: false, text: `Click rate ${Math.round((1 - ratio) * 100)}% below your average: lead with audience quality, not clicks` }); }
    if (perf.costPerClick && bench.costPerClick && perf.costPerClick < bench.costPerClick) { score += 10; signals.push({ good: true, text: "Cheaper per click than your average sponsor paid" }); }
  } else signals.push({ good: false, text: "No stats yet: renewal pitch has nothing to stand on" });
  if (p.paymentStatus === "paid") { score += 15; signals.push({ good: true, text: "Paid in full: no money friction" }); }
  if (daysOverdue(p, now) > 0) { score -= 15; signals.push({ good: false, text: "Payment overdue: collect first, renewal second" }); }
  const prog = deliverableProgress(p);
  if (prog.percent >= 85) { score += 10; signals.push({ good: true, text: "Deliverables nearly complete, proof sent" }); }
  else signals.push({ good: false, text: `Deliverables only ${prog.percent}% complete` });
  if (p.linkCheck?.httpStatus === 200 && p.linkCheck.sponsorFound) { score += 8; signals.push({ good: true, text: "Live link verified with sponsor on page" }); }
  score = Math.max(5, Math.min(95, score));
  const label = score >= 70 ? "Strong" : score >= 50 ? "Warm" : score >= 35 ? "Uncertain" : "Weak";
  return { score, label, signals, nextSlot: nextAvailableSlot(placements, p.slotType, now) };
}

export function evidenceTimeline(p) {
  const events = [];
  const push = (at, kind, title, detail) => { if (at) events.push({ at, kind, title, detail }); };
  push(p.createdAt, "deal", "Placement recorded", `${p.slotType} booked for ${p.publishDate}`);
  for (const item of deliverableState(p)) if (item.done) push(item.at || p.publishDate, "deliverable", item.label, item.phase);
  for (const c of p.linkChecks?.length ? p.linkChecks : p.linkCheck ? [p.linkCheck] : [])
    push(c.checkedAt, "check", `Link check: HTTP ${c.httpStatus ?? "failed"}`, `Sponsor ${c.sponsorFound ? "found" : "not found"} · destination ${c.destinationFound ? "found" : "not found"}${c.htmlSha256 ? ` · SHA-256 ${c.htmlSha256.slice(0, 16)}...` : ""}`);
  for (const s of p.statsHistory?.length ? p.statsHistory : p.stats ? [p.stats] : [])
    push(s.recordedAt, "stats", "Stats snapshot recorded", `${s.opens.toLocaleString()} opens · ${s.sponsorClicks} sponsor clicks · ${s.sourceLabel}`);
  if (p.screenshot) push(p.screenshot.uploadedAt, "evidence", "Screenshot evidence attached", p.screenshot.caption);
  return events.sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

export function chaseSequence(p, now = new Date()) {
  if (!p.dueDate) return [];
  const base = new Date(`${p.dueDate}T00:00:00`);
  const at = (offset) => { const d = new Date(base); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
  const steps = [
    { offset: -3, label: "Friendly reminder", tone: "short" },
    { offset: 0, label: "Due today", tone: "warm" },
    { offset: 3, label: "First chase", tone: "warm" },
    { offset: 7, label: "Firm chase", tone: "firm" },
    { offset: 14, label: "Final notice", tone: "firm" },
  ];
  return steps.map((s) => ({ ...s, date: at(s.offset), state: p.paymentStatus === "paid" ? "done" : daysUntil(at(s.offset), now) < 0 ? "due" : daysUntil(at(s.offset), now) === 0 ? "today" : "upcoming" }));
}
