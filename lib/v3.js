// PartnerProof v3 pure logic: CRM fit, outreach, negotiation, UTM,
// invoice, agreement, audience intelligence. All deterministic, testable.
export const STAGES = ["prospect", "contacted", "negotiating", "booked", "paid", "renewal", "lost"];
export const STAGE_LABEL = { prospect: "Prospects", contacted: "Contacted", negotiating: "Negotiating", booked: "Booked", paid: "Paid", renewal: "Renewal", lost: "Lost" };

export function fitScore(p) {
  let s = 0; const why = [];
  if (p.audienceFit >= 8) { s += 30; why.push("strong audience fit"); } else if (p.audienceFit >= 5) { s += 18; why.push("decent audience fit"); } else why.push("weak audience fit");
  if (p.budgetCents >= 10000) { s += 25; why.push("budget covers top slots"); } else if (p.budgetCents >= 5000) { s += 17; why.push("budget covers a Spotlight"); } else if (p.budgetCents > 0) { s += 8; why.push("small budget, footer only"); } else why.push("budget unknown");
  if (p.warmIntro) { s += 20; why.push("warm intro"); }
  if (p.pastSponsor) { s += 15; why.push("sponsored before"); }
  if (p.launchWindow) { s += 10; why.push("launch window coming"); }
  return { score: Math.min(100, s), why };
}

export function outreachDraft(p, settings, kind = "first") {
  const nl = settings?.newsletterName || "the newsletter";
  const subs = settings?.subscribers ? settings.subscribers.toLocaleString() : "9,400";
  const open = settings?.avgOpenRate || 33;
  if (kind === "followup") return `Hi ${p.contactName || "there"},\n\nQuick follow-up on a sponsor slot in ${nl}. ${subs} subscribers, ${open}% average opens, and every placement gets a public proof page with verified link checks and click results, so you never have to ask whether it ran.\n\nOne Mid-issue Spotlight is open in the next two weeks. Want me to hold it while you check?\n\n${settings?.operatorName || "Sahin"}`;
  if (kind === "renewal") return `Hi ${p.contactName || "there"},\n\nYour last placement's proof page is ready, with verified link checks and results. Happy sponsors usually renew before the calendar fills.\n\nI can hold the same slot for the next issue at the same rate if you confirm this week.\n\n${settings?.operatorName || "Sahin"}`;
  return `Hi ${p.contactName || "there"},\n\nI run ${nl}: ${subs} subscribers, ${open}% average opens, readers who buy tools. ${p.company} looks like a strong fit${p.fitNote ? ` (${p.fitNote})` : ""}.\n\nSponsor slots start at $${(settings?.rates?.footer || 5000) / 100}. Every placement includes a public proof page: verified live link, screenshot evidence, opens and clicks. No screenshot chaos, no "did it run?"\n\nWant the media kit and open dates?\n\n${settings?.operatorName || "Sahin"}`;
}

export function negotiate({ rateCents, offerCents, floorPct = 70 }) {
  const floor = Math.round(rateCents * floorPct / 100);
  const gap = rateCents - offerCents;
  const verdict = offerCents >= rateCents ? "accept" : offerCents >= floor ? "counter" : "walk-away zone";
  const counters = [
    { label: "Hold rate, add value", priceCents: rateCents, note: "Same price, add proof page priority + one social mention. Protects the rate card." },
    { label: "Meet in the middle", priceCents: Math.round((rateCents + Math.max(offerCents, floor)) / 2), note: "One-time goodwill, expires with this slot. Never below floor." },
    { label: "Bundle instead of discount", priceCents: Math.round(rateCents * 3 * 0.85), note: "3 placements at 15% bundle discount. Bigger cheque, same unit economics." },
  ];
  const bundles = [1, 3, 6].map((n) => {
    const disc = n === 1 ? 0 : n === 3 ? 0.15 : 0.25;
    const total = Math.round(rateCents * n * (1 - disc));
    return { n, discountPct: disc * 100, totalCents: total, perCents: Math.round(total / n), savedCents: rateCents * n - total };
  });
  return { floorCents: floor, gapCents: gap, verdict, counters, bundles };
}

export function buildUtm({ destination, source = "newsletter", medium = "sponsor", campaign = "", content = "" }) {
  let url;
  try { url = new URL(destination); } catch { return { ok: false, error: "Destination must be a valid URL." }; }
  if (!["https:", "http:"].includes(url.protocol)) return { ok: false, error: "Only http(s) destinations are allowed." };
  const clean = (v) => String(v).toLowerCase().trim().replace(/[^a-z0-9_-]+/g, "-").replace(/^-|-$/g, "");
  url.searchParams.set("utm_source", clean(source) || "newsletter");
  url.searchParams.set("utm_medium", clean(medium) || "sponsor");
  if (campaign) url.searchParams.set("utm_campaign", clean(campaign));
  if (content) url.searchParams.set("utm_content", clean(content));
  return { ok: true, url: url.toString() };
}

export function invoiceFor(p, settings) {
  const num = `PP-${p.publishDate.replaceAll("-", "")}-${p.id.replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase()}`;
  return {
    number: num,
    issued: p.deliverables?.invoiceSent?.at || p.publishDate,
    due: p.dueDate,
    terms: settings?.paymentTerms || "Net 7. Payment confirms the slot; proof page is sent within 48 hours of publish.",
    lines: [{ desc: `${p.slotType} in "${p.issueTitle}", published ${p.publishDate}`, amountCents: p.priceCents }],
    totalCents: p.priceCents,
  };
}

export function paymentRequest(p, settings) {
  const inv = invoiceFor(p, settings);
  return `Hi ${p.contactName || "there"},\n\nInvoice ${inv.number} for the ${p.slotType} in "${p.issueTitle}" is $${(inv.totalCents / 100).toFixed(2)}, due ${inv.due}. ${inv.terms}\n\nProof page with verified link checks and results: /proof/${p.publicSlug}\n\nThanks,\n${settings?.operatorName || "Sahin"}`;
}

export const TERMS = [
  ["usageRights", "Usage rights", "Sponsor copy and logo used only in the booked issue and proof page."],
  ["exclusivity", "Category exclusivity", "No direct competitor in the same issue. Exclusivity beyond one issue is a paid add-on."],
  ["revisions", "Revisions", "One copy revision included before publish. Creative due 3 days before publish."],
  ["cancellation", "Cancellation", "Free move to a later open slot up to 7 days before publish. Inside 7 days, 50% fee."],
  ["payment", "Payment terms", "Net 7 from invoice. Slot is held on payment or signed confirmation."],
  ["proof", "Proof delivery", "Public proof page with link verification and stats within 48 hours of publish."],
];
export function agreementSummary(p, agreed, settings) {
  const lines = TERMS.map(([k, label, text]) => `${agreed?.[k] ? "[x]" : "[ ]"} ${label}: ${text}`);
  return `Sponsor agreement summary\n${settings?.newsletterName || "Newsletter"} x ${p.sponsorName}\nSlot: ${p.slotType}, issue "${p.issueTitle}", publish ${p.publishDate}, price $${(p.priceCents / 100).toFixed(2)}\n\n${lines.join("\n")}\n\nPlain-language summary for both sides. Not legal advice.`;
}

export function audienceInsights(placements) {
  const pub = placements.filter((p) => p.stats).sort((a, b) => a.publishDate.localeCompare(b.publishDate));
  const trend = pub.map((p) => ({
    date: p.publishDate, sponsor: p.sponsorName, slot: p.slotType, category: p.category || "Tools",
    recipients: p.stats.recipients, openRate: +(p.stats.opens / p.stats.recipients * 100).toFixed(1),
    clicks: p.stats.sponsorClicks, ctr: +(p.stats.sponsorClicks / p.stats.opens * 100).toFixed(2),
  }));
  const growth = trend.length > 1 ? +((trend.at(-1).recipients - trend[0].recipients) / trend[0].recipients * 100).toFixed(1) : 0;
  const by = (key) => {
    const m = {};
    for (const t of trend) { m[t[key]] = m[t[key]] || { n: 0, clicks: 0, ctr: 0 }; m[t[key]].n++; m[t[key]].clicks += t.clicks; m[t[key]].ctr += t.ctr; }
    return Object.entries(m).map(([name, v]) => ({ name, placements: v.n, avgClicks: Math.round(v.clicks / v.n), avgCtr: +(v.ctr / v.n).toFixed(2) })).sort((a, b) => b.avgCtr - a.avgCtr);
  };
  const slots = by("slot"), cats = by("category");
  return { trend, growthPct: growth, slots, categories: cats, bestSlot: slots[0] || null, bestCategory: cats[0] || null,
    avgOpen: trend.length ? +(trend.reduce((a, t) => a + t.openRate, 0) / trend.length).toFixed(1) : 0 };
}

export function testimonials(placements) {
  return placements.filter((p) => p.paymentStatus === "paid" && p.stats).map((p) => ({
    sponsor: p.sponsorName, slot: p.slotType, clicks: p.stats.sponsorClicks,
    quote: p.testimonial || `Proof page landed two days after publish with verified link checks and ${p.stats.sponsorClicks} tracked clicks. Easiest sponsor report we get.`,
    demo: !!p.demo,
  }));
}
