import Link from "next/link";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { money, fmtDate, daysUntil } from "@/lib/format.js";
import { inventoryCalendar, conflicts, riskFlags } from "@/lib/insights.js";

import { privateMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = privateMetadata("Sponsor slot calendar", "/calendar");

export default async function CalendarPage() {
  const { db } = await loadWorkspace({ protected: true, next: "/calendar" });
  const placements = sortPlacements(db);
  const cal = inventoryCalendar(placements, new Date(), 6);
  const clash = conflicts(placements);
  const upcoming = placements
    .filter((p) => (daysUntil(p.publishDate) ?? -1) >= 0)
    .sort((a, b) => a.publishDate.localeCompare(b.publishDate));
  const followUps = placements.filter((p) => p.followUpDate).sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
  const totalOpen = cal.reduce((a, w) => a + w.availableCount, 0);
  const openValue = totalOpen * 6000; // illustrative at $60 average slot
  return (
    <>
      <p className="eyebrow">Sponsor pipeline</p>
      <h1>Inventory calendar</h1>
      <p className="lede">One issue a week, four slots an issue. {totalOpen} slots open in the next six weeks, roughly {money(openValue)} of unsold inventory at a $60 average. Conflicts are flagged the moment they are booked, not on publish morning.</p>

      {clash.length > 0 && (
        <div className="alert-box" role="alert">
          <b>{clash.length} conflict{clash.length > 1 ? "s" : ""} to resolve.</b>{" "}
          {clash.map((c) => `${c.slotType}, ${fmtDate(c.date)}: ${c.list.map((p) => `${p.sponsorName} (${money(p.priceCents, p.currency)})`).join(" vs ")}`).join(". ")}
        </div>
      )}

      <div className="cal-grid">
        {cal.map((week) => (
          <div className="cal-week" key={week.weekStart}>
            <header><b>Week of {week.label}</b><span className="mono small">{week.bookedCount} booked</span></header>
            {week.slots.map((slot) => (
              <div className={`cal-slot ${slot.conflict ? "conflict" : slot.booked.length ? "booked" : "available"}`} key={slot.slotType}>
                <span className="slot-name">{slot.slotType}</span>
                {slot.conflict ? (
                  <>{slot.booked.map((p) => <div key={p.id}><Link href={`/placements/${p.id}`}>{p.sponsorName}</Link> <span className="mono small">{money(p.priceCents, p.currency)}</span></div>)}
                  <b className="small" style={{ color: "var(--red)" }}>Double-booked</b></>
                ) : slot.booked.length ? (
                  <><Link href={`/placements/${slot.booked[0].id}`}>{slot.booked[0].sponsorName}</Link>{" "}
                  <span className="mono small">{money(slot.booked[0].priceCents, slot.booked[0].currency)} · {fmtDate(slot.booked[0].publishDate)}</span></>
                ) : (
                  <Link href={`/placements/new?slot=${encodeURIComponent(slot.slotType)}&date=${week.weekStart}`}>Available, book it</Link>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="grid-2">
        <section>
          <div className="section-head"><h2><span className="no">01</span>Upcoming publishes</h2></div>
          {upcoming.length ? (
            <ul className="checklist">
              {upcoming.map((p) => {
                const flags = riskFlags(p);
                return (
                  <li key={p.id}>
                    <span><b>{p.sponsorName}</b> <span className="muted">{p.slotType}</span><br />
                    <span className="small muted">{fmtDate(p.publishDate)} · in {daysUntil(p.publishDate)}d · {money(p.priceCents, p.currency)}{flags.length ? ` · ${flags[0].text}` : ""}</span></span>
                    <Link href={`/placements/${p.id}`}>Open</Link>
                  </li>
                );
              })}
            </ul>
          ) : <div className="empty">Nothing booked ahead. <Link href="/placements/new">Book a slot</Link></div>}
        </section>
        <section>
          <div className="section-head"><h2><span className="no">02</span>Follow-up diary</h2></div>
          {followUps.length ? (
            <ul className="checklist">
              {followUps.map((p) => {
                const d = daysUntil(p.followUpDate);
                return (
                  <li key={p.id}>
                    <span><b>{p.sponsorName}</b><br /><span className="small muted">{fmtDate(p.followUpDate)}{d === 0 ? " · today" : d < 0 ? ` · ${Math.abs(d)}d late` : ` · in ${d}d`} · {p.paymentStatus.replace("_", " ")}</span></span>
                    <Link href={`/placements/${p.id}#money`}>Chase</Link>
                  </li>
                );
              })}
            </ul>
          ) : <p className="muted">No follow-ups scheduled. Set one on any placement.</p>}
        </section>
      </div>
    </>
  );
}
