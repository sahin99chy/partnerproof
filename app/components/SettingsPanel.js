"use client";
import { useState } from "react";
const STEPS = [["profile", "Newsletter profile set"], ["rates", "Rate card priced"], ["firstPlacement", "First placement booked"],
  ["mediaKit", "Media kit shared"], ["invoice", "First invoice sent"], ["proofSent", "First proof page sent"]];
export function Onboarding({ settings, compact = false }) {
  const [onb, setOnb] = useState(settings.onboarding);
  const done = STEPS.filter(([k]) => onb[k]).length;
  async function toggle(k) {
    const next = { ...onb, [k]: !onb[k] }; setOnb(next);
    await fetch("/api/settings", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ onboarding: next }) });
  }
  return (<div className="card">
    <div className="btn-row" style={{ justifyContent: "space-between" }}><h3 style={{ margin: 0 }}>Getting started</h3><span className="mono small muted">{done}/{STEPS.length}</span></div>
    <div className="progress-track" style={{ margin: "10px 0" }}><div className="progress-fill" style={{ width: `${done / STEPS.length * 100}%` }} /></div>
    <ul className="checklist">{STEPS.map(([k, label]) => <li key={k}>
      <label style={{ display: "flex", gap: 10, alignItems: "center", margin: 0, fontWeight: onb[k] ? 400 : 600 }}>
        <input type="checkbox" checked={!!onb[k]} onChange={() => toggle(k)} /> <span style={{ textDecoration: onb[k] ? "line-through" : "none" }}>{label}</span></label>
    </li>)}</ul>
    {!compact && <p className="small muted">Six steps from empty desk to paid proof. Ticks persist.</p>}
  </div>);
}
export function SettingsForm({ settings }) {
  const [f, setF] = useState({ ...settings, rates: { dedicated: settings.rates.dedicated / 100, top: settings.rates.top / 100, spotlight: settings.rates.spotlight / 100, footer: settings.rates.footer / 100 } });
  const [msg, setMsg] = useState("");
  async function save(e) {
    e.preventDefault();
    const r = await fetch("/api/settings", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    setMsg(r.ok ? "Settings saved. Media kit, outreach and invoices now use these defaults." : "Save failed.");
  }
  const set = (k, v) => setF({ ...f, [k]: v });
  return (<form className="card" onSubmit={save}>
    {msg && <p className="notice" role="status">{msg}</p>}
    <div className="two">
      <div className="field"><label htmlFor="st-news">Newsletter name</label><input id="st-news" value={f.newsletterName} onChange={(e) => set("newsletterName", e.target.value)} /></div>
      <div className="field"><label htmlFor="st-op">Operator name</label><input id="st-op" value={f.operatorName} onChange={(e) => set("operatorName", e.target.value)} /></div>
      <div className="field"><label htmlFor="st-tag">Tagline</label><input id="st-tag" value={f.tagline} onChange={(e) => set("tagline", e.target.value)} /></div>
      <div className="field"><label htmlFor="st-cad">Cadence</label><input id="st-cad" value={f.cadence} onChange={(e) => set("cadence", e.target.value)} /></div>
      <div className="field"><label htmlFor="st-subs">Subscribers</label><input id="st-subs" type="number" min="0" value={f.subscribers} onChange={(e) => set("subscribers", e.target.value)} /></div>
      <div className="field"><label htmlFor="st-open">Average open rate %</label><input id="st-open" type="number" step="0.1" min="0" max="100" value={f.avgOpenRate} onChange={(e) => set("avgOpenRate", e.target.value)} /></div>
    </div>
    <h3>Rate card $</h3>
    <div className="three">
      {[["dedicated", "Dedicated"], ["top", "Top"], ["spotlight", "Spotlight"], ["footer", "Footer"]].map(([k, label]) =>
        <div className="field" key={k}><label htmlFor={`st-rate-${k}`}>{label} rate $</label>
        <input id={`st-rate-${k}`} type="number" min="0" value={f.rates[k]} onChange={(e) => setF({ ...f, rates: { ...f.rates, [k]: e.target.value } })} /></div>)}
    </div>
    <div className="field"><label htmlFor="st-terms">Payment terms</label><textarea id="st-terms" rows="2" value={f.paymentTerms} onChange={(e) => set("paymentTerms", e.target.value)} /></div>
    <div className="field"><label htmlFor="st-seg">Audience segment notes</label><textarea id="st-seg" rows="3" value={f.segmentNotes} onChange={(e) => set("segmentNotes", e.target.value)} /></div>
    <button className="btn" type="submit">Save settings</button>
  </form>);
}
