import Link from "next/link";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { money, fmtDate, daysUntil, pct } from "@/lib/format.js";
import { moneySummary, conflicts, riskFlags, benchmarks, inventoryCalendar } from "@/lib/insights.js";
import PlacementExplorer from "@/app/components/PlacementExplorer.js";
import { Onboarding } from "@/app/components/SettingsPanel.js";

import { privateMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = privateMetadata("Sponsor operations desk", "/dashboard");

export default async function Dashboard() {
  const { db, syncStatus } = await loadWorkspace({ protected: true, next: "/dashboard" });
  const placements = sortPlacements(db);
  const summary = moneySummary(placements);
  const clash = conflicts(placements);
  const bench = benchmarks(placements);
  const cal = inventoryCalendar(placements, new Date(), 3);
  const attention = placements
    .flatMap((p) => riskFlags(p).map((f) => ({ ...f, p })))
    .sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.level] - { high: 0, medium: 1, low: 2 }[b.level]));
  const followUps = placements
    .filter((p) => p.followUpDate)
    .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate))
    .slice(0, 5);
  const settings = db.settings; const prospects = db.prospects;
  const maxClicks = Math.max(1, ...(bench?.rows.map((r) => r.clicks) || [1]));

  return (
    <>
      <p className="eyebrow">Operations desk</p>
      <h1>Good morning. Here is the sponsor week.</h1>
      <p className="lede">{attention.length} things need attention, {money(summary.outstandingCents)} is outstanding, and {summary.forecast30Count} placements publish in the next 30 days worth {money(summary.forecast30Cents)}.</p>

      {syncStatus && !syncStatus.ok && (
        <div className="alert-box" role="alert">
          <b>Public proof sync failed.</b>{" "}
          {syncStatus.failures.join(". ")}. Open the placement and use Sync public proof to retry; the error above is the backend reason.
        </div>
      )}
      {clash.length > 0 && (
        <div className="alert-box" role="alert">
          <b>Slot conflict.</b>{" "}
          {clash.map((c) => `${c.slotType} on ${fmtDate(c.date)} is booked by ${c.list.map((p) => p.sponsorName).join(" and ")}`).join(". ")}.
          One of them needs a new date before publish morning. <Link href="/calendar">Open calendar</Link>
        </div>
      )}

      <div className="ledger">
        <div><b>{money(summary.bookedCents)}</b><span>Booked, all time</span></div>
        <div><b>{money(summary.collectedCents)}</b><span>Collected ({summary.collectionRate}%)</span></div>
        <div className={summary.overdueCents ? "alert" : ""}><b>{money(summary.overdueCents)}</b><span>Overdue, {summary.overdueCount} sponsor{summary.overdueCount === 1 ? "" : "s"}</span></div>
        <div><b>{money(summary.forecast30Cents)}</b><span>Publishing next 30 days</span></div>
        <div><b>{bench ? pct(bench.openRate) : "-"}</b><span>Avg open rate, self-reported</span></div>
      </div>

      <div className="grid-main" style={{ marginTop: 22 }}>
        <section>
          <div className="section-head" style={{ marginTop: 0 }}><h2><span className="no">01</span>Needs attention</h2><span className="small muted">Ranked by money and trust at risk</span></div>
          {attention.length === 0 ? (
            <div className="empty"><b>All clear.</b><p className="small" style={{ marginBottom: 0 }}>No risk flags on any placement. Rare air. Enjoy it.</p></div>
          ) : (
            <ul className="checklist">
              {attention.slice(0, 8).map((f, i) => (
                <li key={i}>
                  <span><span className={`tag tag-${f.level}`}>{f.level}</span>{" "}<b>{f.p.sponsorName}</b> <span className="muted">{f.text}</span></span>
                  <Link href={`/placements/${f.p.id}`}>Fix</Link>
                </li>
              ))}
            </ul>
          )}

          <div className="section-head"><h2><span className="no">02</span>Performance vs your own history</h2><span className="small muted">Self-reported stats</span></div>
          {bench ? (
            <div className="card">
              <div className="bars">
                {bench.rows.map((r) => (
                  <div className="bar-row" key={r.id}>
                    <span>{r.sponsorName}<br /><span className="small muted">{r.slotType}</span></span>
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(4, (r.clicks / maxClicks) * 100)}%` }} /></div>
                    <span className="val">{r.clicks} clicks</span>
                  </div>
                ))}
              </div>
              <p className="small muted" style={{ marginBottom: 0 }}>
                Across {bench.count} measured placements: {pct(bench.openRate)} average open rate, {pct(bench.clickRate, 2)} click rate of opens,
                about ${bench.costPerClick?.toFixed(2)} per sponsor click. Benchmarks come from your placements only, never a made-up industry number.
              </p>
            </div>
          ) : <div className="empty">Record stats on a placement to start your benchmarks.</div>}
        </section>

        <aside>
          <div className="section-head" style={{ marginTop: 0 }}><h2><span className="no">03</span>Follow-ups</h2></div>
          {followUps.length ? (
            <ul className="checklist">
              {followUps.map((p) => {
                const d = daysUntil(p.followUpDate);
                return (
                  <li key={p.id}>
                    <span><b>{p.sponsorName}</b><br /><span className="small muted">{fmtDate(p.followUpDate)}{d === 0 ? " · today" : d < 0 ? ` · ${Math.abs(d)}d late` : ` · in ${d}d`}</span></span>
                    <Link href={`/placements/${p.id}`}>Open</Link>
                  </li>
                );
              })}
            </ul>
          ) : <p className="muted">No follow-ups scheduled.</p>}

          <div className="section-head"><h2><span className="no">04</span>Inventory, next 3 weeks</h2><Link href="/calendar">Full calendar</Link></div>
          <div className="cal-grid" style={{ gridTemplateColumns: "1fr" }}>
            {cal.map((week) => (
              <div className="cal-week" key={week.weekStart}>
                <header><b>Week of {week.label}</b><span className="mono small">{week.availableCount} open{week.conflictCount ? ` · ${week.conflictCount} conflict` : ""}</span></header>
                {week.slots.map((slot) => (
                  <div className={`cal-slot ${slot.conflict ? "conflict" : slot.booked.length ? "booked" : "available"}`} key={slot.slotType}>
                    <span className="slot-name">{slot.slotType}</span>
                    {slot.conflict
                      ? <b>Conflict: {slot.booked.map((p) => p.sponsorName).join(" + ")}</b>
                      : slot.booked.length
                        ? <Link href={`/placements/${slot.booked[0].id}`}>{slot.booked[0].sponsorName}</Link>
                        : <Link href={`/placements/new?slot=${encodeURIComponent(slot.slotType)}&date=${week.weekStart}`}>Available, book it</Link>}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </aside>
      </div>

      <div className="section-head"><h2><span className="no">05</span>All placements</h2><Link className="btn btn-small" href="/placements/new">New placement</Link></div>
      <PlacementExplorer placements={placements} />
    <div className="section-head"><h2><span className="no">05</span>Pipeline and setup</h2><Link href="/pipeline">Open CRM</Link></div>
      <div className="grid-main">
        <div className="card"><p className="eyebrow">Sponsor pipeline</p>
          <p style={{fontFamily:"var(--serif)",fontSize:24,margin:"8px 0"}}>{prospects.filter(x=>!["lost","paid"].includes(x.stage)).length} live sponsors, {money(prospects.filter(x=>!["lost","paid"].includes(x.stage)).reduce((a,x)=>a+x.budgetCents,0))} in budget</p>
          <p className="muted">Prospects to renewal in one board, fit-scored, next action on every card. <Link href="/pipeline">Work the pipeline</Link> · <Link href="/media-kit">Public media kit</Link> · <Link href="/audience">Audience quality</Link></p></div>
        <Onboarding settings={settings} compact />
      </div>
    </>
  );
}
