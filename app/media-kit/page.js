import Link from "next/link";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { audienceInsights, testimonials } from "@/lib/v3.js";
import { money, num, pct, fmtDate, SLOT_TYPES } from "@/lib/format.js";
import { ReserveForm } from "../components/V3Tools.js";
import Logo from "../components/Logo.js";
import { pageMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Newsletter media kit and sponsor rate card", description: "Public media kit with audience stats, sponsor rate card, open newsletter slots and proof-backed placements. Reserve a slot or join the waitlist.", path: "/media-kit" });
function nextDates(n = 4) {
  const out = []; const d = new Date(); d.setHours(0, 0, 0, 0);
  while (out.length < n) { d.setDate(d.getDate() + 1); if ([2, 4, 6].includes(d.getDay())) out.push(d.toISOString().slice(0, 10)); }
  return out;
}
export default async function MediaKit() {
  const { db } = await loadWorkspace({ protected: false, next: "/media-kit" });
  const placements = sortPlacements(db); const s = db.settings; const a = audienceInsights(placements);
  const quotes = testimonials(placements); const bookings = db.bookings;
  const slots = nextDates().flatMap((date) => SLOT_TYPES.map((slotType) => ({
    date, slotType,
    taken: placements.some((p) => p.publishDate === date && p.slotType === slotType)
      || bookings.some((b) => b.date === date && b.slotType === slotType && b.status === "reserved"),
  })));
  const rateRows = [["Dedicated issue", s.rates.dedicated, "Whole issue, your story, one sponsor only"],
    ["Top placement", s.rates.top, "First thing readers see"], ["Mid-issue Spotlight", s.rates.spotlight, "The sweet spot: proof included"],
    ["Footer placement", s.rates.footer, "Steady presence, honest price"]];
  return (<>
    <div className="proof-brand-row"><Logo compact markSize={32} /><span className="small muted">Every placement ships with verified proof</span></div>
    <p className="eyebrow">Public media kit · demo data fictional</p>
    <h1>Sponsor {s.newsletterName.replace(" (demo desk)", "")}.</h1>
    <p className="lede">{s.tagline} {num(s.subscribers)} subscribers, {s.cadence}, {pct(a.avgOpen)} average opens. Every placement ships with a public proof page: verified live link, screenshot evidence, opens and clicks.</p>
    <div className="ledger">
      <div><b>{num(s.subscribers)}</b><span>Subscribers</span></div>
      <div><b>{pct(a.avgOpen)}</b><span>Avg open rate</span></div>
      <div><b>{a.bestSlot ? pct(a.bestSlot.avgCtr, 2) : "-"}</b><span>Best slot click rate</span></div>
      <div><b>48h</b><span>Proof page after publish</span></div>
    </div>
    <div className="section-head"><h2><span className="no">01</span>Rate card</h2><span className="small muted">{s.paymentTerms}</span></div>
    <div className="grid">{rateRows.map(([name, cents, note]) => <div className="card rate-card" key={name}>
      <p className="eyebrow">{name}</p><p className="rate-price">{money(cents)}</p><p className="muted small">{note}. Proof page, link verification and stats included.</p></div>)}</div>
    <div className="section-head"><h2><span className="no">02</span>Open slots</h2><span className="small muted">Taken slots waitlist automatically</span></div>
    <div className="grid-main">
      <div className="card"><ul className="checklist">{slots.slice(0, 12).map((x) => <li key={x.date + x.slotType}>
        <span>{fmtDate(x.date)} · {x.slotType}</span>
        <span className={`tag ${x.taken ? "tag-overdue" : "tag-paid"}`}>{x.taken ? "Taken" : "Open"}</span></li>)}</ul>
        <p className="small muted">Bundle pricing: 3 placements -15%, 6 placements -25%. Category exclusivity per issue included.</p></div>
      <ReserveForm slots={slots} />
    </div>
    <div className="section-head"><h2><span className="no">03</span>Sponsors who got proof</h2><span className="small muted">Fictional demo sponsors</span></div>
    <div className="logo-wall">{quotes.map((q) => <span key={q.sponsor}>{q.sponsor}</span>)}</div>
    <div className="grid" style={{ marginTop: 14 }}>{quotes.map((q) => <figure className="card quote-card" key={q.sponsor}>
      <blockquote>&ldquo;{q.quote}&rdquo;</blockquote>
      <figcaption className="small muted">{q.sponsor} · {q.slot} · {q.clicks} tracked clicks{q.demo ? " · demo" : ""}</figcaption></figure>)}</div>
    <p style={{ marginTop: 22 }}><Link className="btn btn-secondary" href="/audience">See audience quality in detail</Link></p>
  </>);
}
