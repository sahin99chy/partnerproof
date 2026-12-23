"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { money, fmtDate, daysOverdue, PAYMENT_LABELS, SLOT_TYPES } from "@/lib/format.js";
import { deliverableProgress, riskFlags } from "@/lib/insights.js";

// Search / filter / sort over placements, with risk flags inline.
export default function PlacementExplorer({ placements }) {
  const [query, setQuery] = useState("");
  const [payment, setPayment] = useState("all");
  const [slot, setSlot] = useState("all");
  const [sort, setSort] = useState("publish-desc");
  const rows = useMemo(() => {
    let list = placements.filter((p) => {
      const q = query.trim().toLowerCase();
      const hit = !q || `${p.sponsorName} ${p.issueTitle} ${p.slotType}`.toLowerCase().includes(q);
      return hit && (payment === "all" || p.paymentStatus === payment) && (slot === "all" || p.slotType === slot);
    });
    const by = {
      "publish-desc": (a, b) => b.publishDate.localeCompare(a.publishDate),
      "publish-asc": (a, b) => a.publishDate.localeCompare(b.publishDate),
      "price-desc": (a, b) => b.priceCents - a.priceCents,
      "price-asc": (a, b) => a.priceCents - b.priceCents,
      "risk": (a, b) => riskFlags(b).length - riskFlags(a).length,
      "sponsor": (a, b) => a.sponsorName.localeCompare(b.sponsorName),
    };
    return [...list].sort(by[sort] || by["publish-desc"]);
  }, [placements, query, payment, slot, sort]);
  return (
    <div>
      <div className="toolbar" role="search">
        <div className="field grow">
          <label htmlFor="ex-search">Search sponsor or issue</label>
          <input id="ex-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Northwind, January, Spotlight..." />
        </div>
        <div className="field">
          <label htmlFor="ex-payment">Payment</label>
          <select id="ex-payment" value={payment} onChange={(e) => setPayment(e.target.value)}>
            <option value="all">All payment states</option>
            {Object.entries(PAYMENT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ex-slot">Slot</label>
          <select id="ex-slot" value={slot} onChange={(e) => setSlot(e.target.value)}>
            <option value="all">All slots</option>
            {SLOT_TYPES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ex-sort">Sort by</label>
          <select id="ex-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="publish-desc">Publish date, newest</option>
            <option value="publish-asc">Publish date, oldest</option>
            <option value="price-desc">Price, highest</option>
            <option value="price-asc">Price, lowest</option>
            <option value="risk">Most risk flags</option>
            <option value="sponsor">Sponsor A to Z</option>
          </select>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="empty">
          <p style={{ marginTop: 0 }}><b>No placements match.</b></p>
          <p className="small">Try clearing the search, or record a new placement.</p>
          <button className="btn btn-secondary btn-small" onClick={() => { setQuery(""); setPayment("all"); setSlot("all"); }}>Clear filters</button>{" "}
          <Link className="btn btn-small" href="/placements/new">New placement</Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Sponsor</th><th>Issue / slot</th><th>Publish</th><th className="num">Price</th><th>Deliverables</th><th>Payment</th><th>Risk</th><th></th></tr></thead>
            <tbody>
              {rows.map((p) => {
                const prog = deliverableProgress(p);
                const flags = riskFlags(p);
                const overdue = daysOverdue(p);
                return (
                  <tr key={p.id}>
                    <td><b>{p.sponsorName}</b>{p.demo && <> <span className="tag tag-demo">Demo</span></>}<br /><span className="small muted">{p.contactName || "No contact noted"}</span></td>
                    <td>{p.issueTitle}<br /><span className="small muted">{p.slotType}</span></td>
                    <td className="mono">{fmtDate(p.publishDate)}</td>
                    <td className="num mono">{money(p.priceCents, p.currency)}</td>
                    <td>
                      <span className="mono small">{prog.done}/{prog.total}</span>
                      <div className="progress-track" style={{ width: 84, marginTop: 4 }} aria-label={`Deliverables ${prog.percent}% complete`}>
                        <div className={`progress-fill ${prog.percent < 50 ? "bad" : prog.percent < 85 ? "warn" : ""}`} style={{ width: `${prog.percent}%` }} />
                      </div>
                    </td>
                    <td><span className={`tag tag-${p.paymentStatus}`}>{PAYMENT_LABELS[p.paymentStatus]}</span>
                      {overdue > 0 && <><br /><span className="small" style={{ color: "var(--red)" }}>{overdue}d overdue</span></>}</td>
                    <td>{flags.length ? <span className={`tag tag-${flags[0].level}`}>{flags.length} flag{flags.length > 1 ? "s" : ""}</span> : <span className="small muted">Clear</span>}</td>
                    <td style={{ whiteSpace: "nowrap" }}><Link href={`/placements/${p.id}`}>Open</Link> · <Link href={`/proof/${p.publicSlug}`}>Proof</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted">{rows.length} of {placements.length} placements shown.</p>
    </div>
  );
}
