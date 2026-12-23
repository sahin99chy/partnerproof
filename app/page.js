import Link from "next/link";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { money, num, pct, derivedStats, fmtDate } from "@/lib/format.js";
import { moneySummary, conflicts, riskFlags, benchmarks } from "@/lib/insights.js";
import { testimonials } from "@/lib/v3.js";
import { SITE_URL } from "@/lib/seo.js";

import { pageMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
const FAQ = [
  ["What is PartnerProof?", "PartnerProof is a sponsor operations desk for solo newsletter operators. It manages sponsor pipeline, slot inventory, deliverables, verified proof pages, invoices, payment follow-up, pricing and renewals in one place."],
  ["What does a sponsor proof page verify?", "It records the live issue URL, HTTP status, whether the sponsor and destination appear on the fetched page, the check time and a SHA-256 content hash. Opens and clicks are shown separately and labelled self-reported."],
  ["Can PartnerProof stop a double-booked newsletter slot?", "Yes. The inventory calendar flags two placements booked into the same slot and date, and the public media kit waitlists taken slots instead of selling them twice."],
  ["How should a solo newsletter price a sponsor placement?", "Start from recipients, open rate, click rate and slot position. The pricing helper shows a suggested range, expected opens and clicks, and whether a current price looks under, fair or over for that audience."],
];
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "SoftwareApplication", name: "PartnerProof", applicationCategory: "BusinessApplication", operatingSystem: "Web",
      url: SITE_URL, description: "Sponsor operations desk for solo newsletter operators: pipeline, slot calendar, deliverables, verified proof pages, invoices, payment chase, pricing and renewals.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Free for first placements; sponsors never pay to open a proof page." },
      featureList: ["Sponsor pipeline CRM", "Slot inventory calendar with conflict flags", "Verified sponsor proof pages", "Invoice generator", "Payment chase drafts", "Sponsor pricing calculator", "Public media kit"] },
    { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ],
};

export const metadata = pageMetadata({ path: "/" });

export default async function Home() {
  const { db } = await loadWorkspace({ protected: false, next: "/" });
  const placements = sortPlacements(db);
  const demo = placements.find((p) => p.id === "demo-northwind") || placements[0];
  const s = derivedStats(demo);
  const summary = moneySummary(placements);
  const clash = conflicts(placements);
  const flags = placements.flatMap((p) => riskFlags(p).map((f) => ({ ...f, sponsor: p.sponsorName })));
  const bench = benchmarks(placements);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <section className="hero" aria-labelledby="home-title">
        <p className="eyebrow">For solo newsletter operators who sell sponsor slots</p>
        <div className="hero-grid">
          <div>
            <h1 id="home-title">The placement ran. The money has not. The proof is in a chat thread.</h1>
            <p className="lede">PartnerProof is the operations desk for one-person newsletters: slot inventory that cannot double-book, deliverables that cannot quietly slip, evidence a sponsor can verify, a payment chase that writes itself, and pricing maths before you quote.</p>
            <p style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: 0 }}>
              <Link className="btn" href="/dashboard">Open the operations desk</Link>
              <Link className="btn btn-secondary" href={`/proof/${demo.publicSlug}`}>See a sponsor proof page</Link>
            </p>
          </div>
          <div className="panel-dark">
            <p className="eyebrow" style={{ color: "#b7d9a8" }}>Demo desk, right now</p>
            <p style={{ fontFamily: "var(--serif)", fontSize: 24, margin: "8px 0" }}>{money(summary.outstandingCents)} still outstanding</p>
            <p className="muted small" style={{ margin: 0 }}>
              {summary.overdueCount} overdue payment · {clash.length} slot conflict · {flags.length} risk flags across {placements.length} placements.
              That is the week PartnerProof exists to fix. Fictional demo data, real workflow.
            </p>
          </div>
        </div>
      </section>

      <div className="section-head"><h2><span className="no">01</span>The pain, itemised</h2><span className="small muted">Every solo operator has lived all four</span></div>
      <div className="grid-main">
        <ol className="pain-list">
          <li><div><b>Double-booked slot.</b> <span className="muted">Two sponsors, one Spotlight, discovered on publish morning. PartnerProof flags the conflict the moment the second booking lands.</span></div></li>
          <li><div><b>Copy and banner chased in DMs.</b> <span className="muted">Deliverables checklist per placement with risk flags as publish day approaches, so missing creative surfaces on Tuesday, not deadline night.</span></div></li>
          <li><div><b>&ldquo;Did it actually run?&rdquo;</b> <span className="muted">Link checks with a content hash, screenshot evidence, stats snapshots, and a dispute-ready report. Proof sent is a tracked deliverable, not a hope.</span></div></li>
          <li><div><b>Invoice sent, then silence.</b> <span className="muted">Aging buckets, days overdue, and a five-step chase sequence with dated drafts, from friendly reminder to final notice.</span></div></li>
        </ol>
        <div className="card">
          <p className="eyebrow">Demo proof, sponsor view</p>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: 21, marginTop: 8 }}>{demo.sponsorName} in &ldquo;{demo.issueTitle}&rdquo;</h3>
          <p className="muted small">{demo.slotType} · {fmtDate(demo.publishDate)} · {money(demo.priceCents, demo.currency)} · <span className={`tag tag-${demo.paymentStatus}`}>{demo.paymentStatus}</span></p>
          {s && (
            <div className="ledger" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div><b>{num(s.opens)}</b><span>Opens, {pct(s.openRate)}</span></div>
              <div><b>{s.sponsorClicks}</b><span>Sponsor clicks</span></div>
              <div><b>{demo.linkCheck.httpStatus}</b><span>Live link status</span></div>
              <div><b>{bench ? pct(bench.clickRate, 2) : "-"}</b><span>Avg click rate</span></div>
            </div>
          )}
          <p className="hash" style={{ marginTop: 12 }}>SHA-256 {demo.linkCheck.htmlSha256}</p>
          <p style={{ marginBottom: 0 }}><Link href={`/proof/${demo.publicSlug}`}>Open the full proof page</Link></p>
        </div>
      </div>

      <div className="section-head"><h2><span className="no">02</span>One desk, every sponsor job</h2><Link href="/placements/new">Record a placement</Link></div>
      <div className="grid">
        <div className="card"><p className="eyebrow">Calendar</p><h3>Inventory without collisions</h3><p className="muted">Six weeks of slots, booked, available, and conflicted at a glance. Click an open slot to book it prefilled.</p><Link href="/calendar">Open calendar</Link></div>
        <div className="card"><p className="eyebrow">Deliverables</p><h3>Nothing slips quietly</h3><p className="muted">Copy, banner, UTM link, publish, proof sent, invoice, payment, renewal. Eight tracked steps with overdue risk flags.</p><Link href="/dashboard">See risk flags</Link></div>
        <div className="card"><p className="eyebrow">Evidence vault</p><h3>Dispute-ready by default</h3><p className="muted">Link-check history, stats snapshots, screenshot, hash, and a printable export report for the day a sponsor questions the invoice.</p><Link href={`/placements/${demo.id}`}>Open evidence timeline</Link></div>
        <div className="card"><p className="eyebrow">Money</p><h3>Collect like a business</h3><p className="muted">Booked, collected, overdue, forecast, aging buckets, and chase drafts dated from the due date.</p><Link href="/money">Open money view</Link></div>
        <div className="card"><p className="eyebrow">Pricing</p><h3>Quote from maths</h3><p className="muted">Recipients, open rate, click rate, slot. Suggested range with reasoning, and a verdict on the price you were about to charge.</p><Link href="/pricing">Try the pricing helper</Link></div>
        <div className="card"><p className="eyebrow">Pipeline CRM</p><h3>Prospects to paid</h3><p className="muted">Fit-scored sponsor pipeline with last touch, next action and outreach drafts. No sponsor dies in a spreadsheet.</p><Link href="/pipeline">Open pipeline</Link></div>
        <div className="card"><p className="eyebrow">Media kit</p><h3>Sponsors book themselves</h3><p className="muted">Public rate card, open slots, reserve form with automatic waitlist, and a proof wall that sells the next slot.</p><Link href="/media-kit">See media kit</Link></div>
        <div className="card"><p className="eyebrow">Negotiation</p><h3>Counter with maths</h3><p className="muted">Walk-away floor, counter options and bundle pricing when a sponsor offers less than your rate.</p><Link href="/negotiate">Try negotiation helper</Link></div>
        <div className="card"><p className="eyebrow">Renewal</p><h3>Ask while it is warm</h3><p className="muted">Renewal signals scored from your own benchmarks, next open slot recommended, pitch variants with honest scarcity.</p><Link href={`/placements/${demo.id}#renewal`}>See renewal engine</Link></div>
      </div>

      <div className="section-head"><h2><span className="no">03</span>Sponsors who got proof</h2><span className="small muted">Fictional demo sponsors</span></div>
      <div className="logo-wall">{testimonials(placements).map((q) => <span key={q.sponsor}>{q.sponsor}</span>)}</div>
      <div className="grid" style={{ marginTop: 14 }}>{testimonials(placements).map((q) => <figure className="card quote-card" key={q.sponsor}>
        <blockquote>&ldquo;{q.quote}&rdquo;</blockquote><figcaption className="small muted">{q.sponsor} · {q.slot} · {q.clicks} tracked clicks · demo</figcaption></figure>)}</div>
      <div className="section-head"><h2><span className="no">04</span>Questions operators ask</h2><Link href="/media-kit">See the public media kit</Link></div>
      <div className="grid-2">{FAQ.map(([q, a]) => <section className="card" key={q}><h3>{q}</h3><p className="muted" style={{ marginBottom: 0 }}>{a}</p></section>)}</div>
      <div className="section-head"><h2><span className="no">05</span>Honest by design</h2></div>
      <div className="grid-2">
        <div className="card-flat">
          <h3>Self-reported means self-reported</h3>
          <p className="muted" style={{ marginBottom: 0 }}>Opens and clicks are labelled with their source everywhere they appear, including the sponsor proof page. The link check is the verified part, and it says exactly what it verified: status, sponsor on page, destination on page, hash, timestamp.</p>
        </div>
        <div className="card-flat">
          <h3>Runs at $0 on Amplify Basic</h3>
          <p className="muted" style={{ marginBottom: 0 }}>One backend, no separately billed storage or AI services, drafts generated deterministically from your numbers. Free for your first placements; paid later for operators running slots every week. Sponsors never pay to open a proof page.</p>
        </div>
      </div>
    </>
  );
}
