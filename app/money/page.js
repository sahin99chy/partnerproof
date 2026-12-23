import Link from "next/link";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { money, fmtDate, daysOverdue, PAYMENT_LABELS } from "@/lib/format.js";
import { moneySummary } from "@/lib/insights.js";
import ChasePanel from "@/app/components/ChasePanel.js";

import { privateMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = privateMetadata("Sponsor money and payment chase", "/money");

export default async function MoneyPage() {
  const { db } = await loadWorkspace({ protected: true, next: "/money" });
  const placements = sortPlacements(db);
  const summary = moneySummary(placements);
  const outstanding = placements.filter((p) => p.paymentStatus !== "paid")
    .sort((a, b) => daysOverdue(b) - daysOverdue(a));
  const maxForecast = Math.max(1, ...summary.forecast.map((f) => f.cents));
  const maxAging = Math.max(1, ...summary.aging.map((a) => a.cents));
  return (
    <>
      <p className="eyebrow">Money view</p>
      <h1>Booked is vanity. Collected is sanity.</h1>
      <p className="lede">{money(summary.collectedCents)} collected of {money(summary.bookedCents)} booked. {money(summary.outstandingCents)} is still out there, {money(summary.overdueCents)} of it overdue.</p>

      <div className="ledger">
        <div><b>{money(summary.bookedCents)}</b><span>Booked</span></div>
        <div><b>{money(summary.collectedCents)}</b><span>Collected</span></div>
        <div><b>{money(summary.outstandingCents)}</b><span>Outstanding</span></div>
        <div className={summary.overdueCents ? "alert" : ""}><b>{money(summary.overdueCents)}</b><span>Overdue</span></div>
        <div><b>{money(summary.forecast30Cents)}</b><span>Forecast, next 30 days</span></div>
      </div>

      <div className="grid-2" style={{ marginTop: 22 }}>
        <section className="card">
          <h3>Aging: how old is the unpaid money?</h3>
          <div className="bars" style={{ marginTop: 14 }}>
            {summary.aging.map((bucket, i) => (
              <div className="bar-row" key={bucket.label}>
                <span>{bucket.label}<br /><span className="small muted">{bucket.count} sponsor{bucket.count === 1 ? "" : "s"}</span></span>
                <div className="bar-track"><div className={`bar-fill ${i === 0 ? "" : i < 3 ? "ochre" : "red"}`} style={{ width: `${Math.max(bucket.cents ? 4 : 0, (bucket.cents / maxAging) * 100)}%` }} /></div>
                <span className="val">{money(bucket.cents)}</span>
              </div>
            ))}
          </div>
          <p className="small muted" style={{ marginBottom: 0 }}>Money past 14 days rarely arrives without a firm chase. The sequence below is dated for exactly that.</p>
        </section>
        <section className="card">
          <h3>Forecast: booked value by publish week</h3>
          <div className="bars" style={{ marginTop: 14 }}>
            {summary.forecast.map((week) => (
              <div className="bar-row" key={week.label}>
                <span>Week of {week.label}</span>
                <div className="bar-track"><div className="bar-fill ink" style={{ width: `${Math.max(week.cents ? 4 : 0, (week.cents / maxForecast) * 100)}%` }} /></div>
                <span className="val">{money(week.cents)}</span>
              </div>
            ))}
          </div>
          <p className="small muted" style={{ marginBottom: 0 }}>Empty weeks are unsold inventory. <Link href="/calendar">See open slots</Link> and price them with the <Link href="/pricing">pricing helper</Link>.</p>
        </section>
      </div>

      <div className="grid-main" style={{ marginTop: 8 }}>
        <section>
          <div className="section-head"><h2><span className="no">01</span>Outstanding ledger</h2></div>
          {outstanding.length ? (
            <div className="table-wrap"><table>
              <thead><tr><th>Sponsor</th><th>Slot</th><th className="num">Amount</th><th>Due</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {outstanding.map((p) => (
                  <tr key={p.id}>
                    <td><b>{p.sponsorName}</b>{p.demo && <> <span className="tag tag-demo">Demo</span></>}</td>
                    <td>{p.slotType}<br /><span className="small muted">{fmtDate(p.publishDate)}</span></td>
                    <td className="num mono">{money(p.priceCents, p.currency)}</td>
                    <td className="mono">{fmtDate(p.dueDate)}{daysOverdue(p) > 0 && <><br /><span style={{ color: "var(--red)" }}>{daysOverdue(p)}d overdue</span></>}</td>
                    <td><span className={`tag tag-${p.paymentStatus}`}>{PAYMENT_LABELS[p.paymentStatus]}</span></td>
                    <td><Link href={`/placements/${p.id}#money`}>Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          ) : <div className="empty"><b>Ledger clear.</b> Nothing outstanding.</div>}
        </section>
        <aside>
          <div className="section-head"><h2><span className="no">02</span>Chase, dated</h2></div>
          <ChasePanel placements={placements} />
        </aside>
      </div>
    </>
  );
}
