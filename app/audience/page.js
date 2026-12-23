import { audienceInsights } from "@/lib/v3.js";
import { loadWorkspace } from "@/lib/server-data.js";
import { sortPlacements } from "@/lib/workspace.js";
import { num, pct, fmtDate } from "@/lib/format.js";
import { pageMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata({ title: "Newsletter audience quality", description: "Audience growth, open-rate trend, slot and category performance for sponsors evaluating a newsletter placement.", path: "/audience" });
export default async function Audience() {
  const { db } = await loadWorkspace({ protected: false, next: "/audience" });
  const a = audienceInsights(sortPlacements(db)); const s = db.settings;
  const maxR = Math.max(...a.trend.map((t) => t.recipients), 1);
  return (<>
    <p className="eyebrow">Audience quality</p>
    <h1>Proof the readers are worth paying for.</h1>
    <p className="lede">{num(s.subscribers)} subscribers, {pct(a.avgOpen)} average opens across published sponsor issues, list growth {a.growthPct >= 0 ? "+" : ""}{a.growthPct}% over the measured window. Self-reported stats, labelled honestly.</p>
    <div className="ledger">
      <div><b>{num(s.subscribers)}</b><span>Subscribers</span></div>
      <div><b>{pct(a.avgOpen)}</b><span>Avg open rate</span></div>
      <div><b>{a.bestSlot?.name || "-"}</b><span>Best slot by click rate</span></div>
      <div><b>{a.bestCategory?.name || "-"}</b><span>Best sponsor category</span></div>
    </div>
    <div className="section-head"><h2><span className="no">01</span>Growth and engagement trend</h2><span className="small muted">Per published sponsor issue</span></div>
    <div className="card"><div className="bars">
      {a.trend.map((t) => <div className="bar-row" key={t.date + t.sponsor}>
        <span>{fmtDate(t.date)}<br /><span className="small muted">{t.sponsor}</span></span>
        <div className="bar-track"><div className="bar-fill" style={{ width: `${t.recipients / maxR * 100}%` }} /></div>
        <span className="val">{num(t.recipients)} · {pct(t.openRate)}</span></div>)}
    </div></div>
    <div className="grid-2">
      <div><div className="section-head"><h2><span className="no">02</span>Slot performance</h2></div>
        <div className="table-wrap"><table className="mini-table"><thead><tr><th>Slot</th><th className="num">Runs</th><th className="num">Avg clicks</th><th className="num">Click rate</th></tr></thead>
        <tbody>{a.slots.map((x) => <tr key={x.name}><td>{x.name}</td><td className="num">{x.placements}</td><td className="num">{x.avgClicks}</td><td className="num">{pct(x.avgCtr, 2)}</td></tr>)}</tbody></table></div></div>
      <div><div className="section-head"><h2><span className="no">03</span>Category performance</h2></div>
        <div className="table-wrap"><table className="mini-table"><thead><tr><th>Category</th><th className="num">Runs</th><th className="num">Avg clicks</th><th className="num">Click rate</th></tr></thead>
        <tbody>{a.categories.map((x) => <tr key={x.name}><td>{x.name}</td><td className="num">{x.placements}</td><td className="num">{x.avgClicks}</td><td className="num">{pct(x.avgCtr, 2)}</td></tr>)}</tbody></table></div></div>
    </div>
    <div className="section-head"><h2><span className="no">04</span>Segment notes</h2><span className="small muted">Edited in Settings</span></div>
    <div className="panel-dark"><p style={{ fontFamily: "var(--serif)", fontSize: 20, margin: 0, lineHeight: 1.45 }}>{s.segmentNotes}</p></div>
    <p className="small muted">Insight: {a.bestSlot ? `${a.bestSlot.name} earns the strongest click rate (${pct(a.bestSlot.avgCtr, 2)}). Price it like it.` : "Publish more sponsor issues to unlock slot insight."}</p>
  </>);
}
