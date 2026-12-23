import { notFound } from "next/navigation";
import Link from "next/link";
import { loadPublicProof } from "@/lib/server-data.js";
import { money, num, pct, fmtDate, fmtDateTime, derivedStats, PAYMENT_LABELS } from "@/lib/format.js";
import { deliverableState, benchmarks, performance, nextAvailableSlot } from "@/lib/insights.js";
import CopyButton from "@/app/components/CopyButton.js";
import Logo from "@/app/components/Logo.js";
import { privateMetadata } from "@/lib/seo.js";

export const dynamic = "force-dynamic";
// Sponsor proof pages are share-by-link documents, not search landing pages.
export async function generateMetadata({ params }) {
  const { slug } = await params;
  return privateMetadata("Sponsor placement proof", `/proof/${slug}`);
}

export default async function ProofPage({ params }) {
  const { slug } = await params;
  const snap = await loadPublicProof(slug);
  if (!snap) notFound();
  const p = snap.placement;
  const all = snap.all;
  const s = derivedStats(p);
  const perf = performance(p);
  const bench = benchmarks(all, p.id);
  const c = p.linkCheck;
  const deliverables = deliverableState(p).filter((d) => !["invoiceSent", "paymentReceived", "renewalAsked"].includes(d.key));
  const nextSlot = nextAvailableSlot(all, p.slotType);
  const verified = c?.httpStatus === 200 && c.sponsorFound;
  const booked = p.status === "booked" || p.publishDate > new Date().toISOString().slice(0, 10);
  const ctaDraft = `Hi Sahin, the ${p.slotType} in "${p.issueTitle}" worked for us (${s ? `${num(s.opens)} opens, ${s.sponsorClicks} clicks` : "proof page received"}). We would like to book the next ${p.slotType}${nextSlot ? `, week of ${nextSlot.weekLabel}` : ""}. Please hold it and send the invoice.`;
  return (
    <>
      <div className="proof-head">
        <div className="proof-brand-row"><Logo compact markSize={32} /><span className="small muted">Verified placement record</span></div>
        <p className="eyebrow">Sponsor placement proof {p.demo && "· demo data"}</p>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ marginBottom: 6 }}>{p.sponsorName}</h1>
            <p className="lede" style={{ margin: 0 }}>{p.slotType} in &ldquo;{p.issueTitle}&rdquo;, {booked ? <>booked for {fmtDate(p.publishDate)}, not published yet</> : <>published {fmtDate(p.publishDate)}</>}.</p>
          </div>
          {verified && <span className="verified-stamp">Link verified</span>}
        </div>
      </div>

      <div className="panel-dark" style={{ marginBottom: 20 }}>
        <p className="eyebrow" style={{ color: "#b7d9a8" }}>Executive summary</p>
        <p style={{ fontFamily: "var(--serif)", fontSize: 22, lineHeight: 1.35, margin: "8px 0 0" }}>
          {s
            ? <>Your placement reached <b>{num(s.opens)} readers</b> who opened the issue ({pct(s.openRate)} of {num(s.recipients)} recipients) and sent <b>{s.sponsorClicks} clicks</b> to your destination
              {perf?.costPerClick ? <>, about <b>${perf.costPerClick.toFixed(2)} per click</b></> : null}.
              {verified ? " The live page was fetched and verified with your name and destination link on it." : ""}</>
            : booked ? <>Your placement is booked for {fmtDate(p.publishDate)} and has not published yet. This page is your booking record; verified link checks and audience results will appear here after publication.</>
            : <>Your placement is live at the link below. Audience results will appear here once recorded, labelled with their source.</>}
        </p>
        <p className="muted small" style={{ marginBottom: 0 }}>Audience numbers are self-reported by the operator with source noted. Link verification is recorded independently below.</p>
      </div>

      <div className="ledger">
        <div><b>{s ? num(s.recipients) : "-"}</b><span>Recipients</span></div>
        <div><b>{s ? num(s.opens) : "-"}</b><span>Opens{s ? `, ${pct(s.openRate)}` : ""}</span></div>
        <div><b>{s ? num(s.views) : "-"}</b><span>Total views</span></div>
        <div><b>{s ? s.sponsorClicks : "-"}</b><span>Sponsor clicks{s ? `, ${pct(s.clickRate, 2)} of opens` : ""}</span></div>
        <div><b>{c?.httpStatus ?? "-"}</b><span>Live link status</span></div>
      </div>

      <div className="grid-2" style={{ marginTop: 20 }}>
        <section className="card">
          <h3>Verified checks</h3>
          {c ? (
            <dl className="kv">
              <dt>Checked</dt><dd>{fmtDateTime(c.checkedAt)}</dd>
              <dt>HTTP status</dt><dd>{c.httpStatus ?? "failed"}</dd>
              <dt>Page title</dt><dd>{c.pageTitle || "not found"}</dd>
              <dt>Sponsor on page</dt><dd>{c.sponsorFound ? "Yes" : "No"}</dd>
              <dt>Destination on page</dt><dd>{c.destinationFound ? "Yes" : "No"}</dd>
              <dt>Final URL</dt><dd><a href={c.finalUrl || p.liveUrl} target="_blank" rel="noreferrer">{c.finalUrl || p.liveUrl}</a></dd>
              {c.htmlSha256 && <><dt>Content hash</dt><dd className="hash">SHA-256 {c.htmlSha256}</dd></>}
              {c.errorMessage && <><dt>Note</dt><dd>{c.errorMessage}</dd></>}
            </dl>
          ) : <p className="muted">Link check not run yet. It will appear here with timestamp and content hash.</p>}
          <p className="small muted" style={{ marginBottom: 0 }}>
            {booked ? "Planned issue:" : "Live issue:"} <a href={p.liveUrl} target="_blank" rel="noreferrer">{p.liveUrl}</a><br />
            Your destination: <a href={p.destinationUrl} target="_blank" rel="noreferrer">{p.destinationUrl}</a>
            {p.showPrice && <><br />Agreed price: <b>{money(p.priceCents, p.currency)}</b> · {PAYMENT_LABELS[p.paymentStatus]}</>}
          </p>
        </section>
        <section className="card">
          <h3>Deliverables completed</h3>
          <ul className="checklist">
            {deliverables.map((d) => (
              <li key={d.key}><span>{d.label}</span><b>{d.done ? `Done${d.at ? ` · ${fmtDate(d.at)}` : ""}` : "Pending"}</b></li>
            ))}
          </ul>
          {bench && s && (
            <p className="small muted" style={{ marginBottom: 0 }}>
              Audience context: this issue opened at {pct(s.openRate)} against a {pct(bench.openRate)} average across the operator&apos;s last {bench.count} measured placements,
              with a {pct(s.clickRate, 2)} click rate against {pct(bench.clickRate, 2)} average. Self-reported stats.
            </p>
          )}
        </section>
      </div>

      {s && <p className="small muted">Results source: {s.sourceLabel}. Recorded {fmtDateTime(s.recordedAt)}. Opens and clicks are self-reported by the operator, not independently verified.</p>}

      {p.screenshot && (
        <>
          <div className="section-head"><h2><span className="no">01</span>Screenshot evidence</h2></div>
          <img className="shot" src={p.screenshot.dataUrl} alt={p.screenshot.caption || `Screenshot evidence of the ${p.sponsorName} placement in ${p.issueTitle}`} loading="lazy" decoding="async" />
          <p className="small muted">{p.screenshot.caption} · uploaded {fmtDateTime(p.screenshot.uploadedAt)}</p>
        </>
      )}

      <div className="section-head"><h2><span className="no">02</span>Next placement</h2></div>
      <div className="card">
        <p style={{ marginTop: 0 }}>
          {nextSlot
            ? <>The next open <b>{p.slotType}</b> is the <b>week of {nextSlot.weekLabel}</b>. One sponsor per slot per issue, renewals held first.</>
            : <>The <b>{p.slotType}</b> is booked for the next eight weeks. Join the waitlist by replying to the operator.</>}
        </p>
        <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 0 }}>
          <CopyButton text={ctaDraft} label="Copy booking reply" className="btn btn-small" />
          <Link className="btn btn-secondary btn-small" href={`/placements/${p.id}/report`}>Print this proof</Link>
        </p>
        <p className="small muted" style={{ marginBottom: 0 }}>Copy the reply, paste it into your email thread with the operator, done. No account needed.</p>
      </div>
      <p className="small muted">This page shows only proof fields the operator chose to publish. Print it or save as PDF for your records.</p>
    </>
  );
}
