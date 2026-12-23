"use client";
import { useState } from "react";
import { STAGES, STAGE_LABEL, fitScore, outreachDraft } from "@/lib/v3.js";
import { money, fmtDate } from "@/lib/format.js";
import CopyButton from "./CopyButton.js";

export default function PipelineBoard({ initial, settings }) {
  const [list, setList] = useState(initial);
  const [form, setForm] = useState({ company: "", contactName: "", category: "Tools", budget: "", audienceFit: 7, warmIntro: false, fitNote: "" });
  const [msg, setMsg] = useState(""); const [openDraft, setOpenDraft] = useState(null);
  async function patch(id, body) {
    const r = await fetch("/api/prospects", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...body }) });
    const d = await r.json(); if (r.ok) setList((l) => l.map((p) => p.id === id ? d.prospect : p)); else setMsg(d.error || "Update failed.");
  }
  async function add(e) {
    e.preventDefault();
    const r = await fetch("/api/prospects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json();
    if (r.ok) { setList((l) => [d.prospect, ...l]); setForm({ ...form, company: "", contactName: "", fitNote: "" }); setMsg(`${d.prospect.company} added to Prospects.`); }
    else setMsg(d.error || "Could not add prospect.");
  }
  return (<>
    {msg && <p className="notice" role="status">{msg}</p>}
    <ul className="pipeline-summary" aria-label="Pipeline stages">
      {STAGES.map((stage, i) => { const col = list.filter((p) => p.stage === stage); return (
        <li key={stage}><a href={`#stage-${stage}`}><span className="mono">{String(i + 1).padStart(2, "0")}</span>{STAGE_LABEL[stage]}<span className="mono">{col.length}</span></a></li>); })}
    </ul>
    <div className="pipeline">
      {STAGES.map((stage, i) => { const col = list.filter((p) => p.stage === stage); return (
        <section key={stage} id={`stage-${stage}`} className="pipe-col" aria-labelledby={`stage-${stage}-title`}>
          <header><span className="stage-no">{String(i + 1).padStart(2, "0")}</span><span className="mono small muted">{col.length} sponsor{col.length === 1 ? "" : "s"}</span><h2 id={`stage-${stage}-title`}>{STAGE_LABEL[stage]}</h2><span className="stage-total">{money(col.reduce((a, p) => a + p.budgetCents, 0))} stated budget</span></header>
          {col.map((p) => { const fit = fitScore(p); return (
            <article key={p.id} className="pipe-card">
              <div className="pipe-top"><b>{p.company}</b><span className={`fit fit-${fit.score >= 70 ? "hi" : fit.score >= 45 ? "mid" : "lo"}`} title={fit.why.join(", ")}>{fit.score}</span></div>
              <p className="small muted" style={{ margin: "2px 0" }}>{p.contactName} · {p.category} · budget {p.budgetCents ? money(p.budgetCents) : "unknown"}</p>
              <p className="small" style={{ margin: "4px 0" }}>{p.fitNote}</p>
              <p className="small muted" style={{ margin: "4px 0" }}>Fit: {fit.why.join(", ")}. Last touch {p.lastTouch ? fmtDate(p.lastTouch) : "never"}.</p>
              <p className="small" style={{ margin: "4px 0" }}><b>Next:</b> {p.nextAction}{p.nextDate ? ` (${fmtDate(p.nextDate)})` : ""}</p>
              <label className="small">Move stage
                <select aria-label={`Stage for ${p.company}`} value={p.stage} onChange={(e) => patch(p.id, { stage: e.target.value })}>
                  {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
                </select></label>
              <div className="btn-row">
                <button type="button" className="btn btn-secondary btn-small" onClick={() => patch(p.id, { touch: true })}>Log touch today</button>
                <button type="button" className="btn btn-secondary btn-small" aria-expanded={openDraft === p.id}
                  onClick={() => setOpenDraft(openDraft === p.id ? null : p.id)}>Outreach draft</button>
              </div>
              {openDraft === p.id && <div>
                {["first", "followup", "renewal"].map((k) => <div key={k} style={{ marginTop: 10 }}>
                  <div className="btn-row"><b className="small" style={{ textTransform: "capitalize" }}>{k}</b>
                  <CopyButton text={outreachDraft(p, settings, k)} label={`Copy ${k}`} /></div>
                  <pre className="draft">{outreachDraft(p, settings, k)}</pre></div>)}
              </div>}
            </article>); })}
          {!col.length && <p className="empty small">No sponsors here yet.</p>}
        </section>); })}
    </div>
    <div className="section-head"><h2><span className="no">+</span>Add a prospect</h2><span className="small muted">Fit score is computed, not vibes</span></div>
    <form className="card" onSubmit={add}>
      <div className="three">
        <div className="field"><label htmlFor="pr-company">Company</label><input id="pr-company" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
        <div className="field"><label htmlFor="pr-contact">Contact name</label><input id="pr-contact" required value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></div>
        <div className="field"><label htmlFor="pr-cat">Category</label><input id="pr-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
        <div className="field"><label htmlFor="pr-budget">Budget $</label><input id="pr-budget" type="number" min="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></div>
        <div className="field"><label htmlFor="pr-fit">Audience fit 1-10</label><input id="pr-fit" type="number" min="1" max="10" value={form.audienceFit} onChange={(e) => setForm({ ...form, audienceFit: e.target.value })} /></div>
        <div className="field"><label htmlFor="pr-note">Fit note</label><input id="pr-note" value={form.fitNote} onChange={(e) => setForm({ ...form, fitNote: e.target.value })} placeholder="Why this sponsor, why now" /></div>
      </div>
      <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={form.warmIntro} onChange={(e) => setForm({ ...form, warmIntro: e.target.checked })} /> Warm intro</label>
      <p style={{ marginBottom: 0 }}><button className="btn" type="submit">Add prospect</button></p>
    </form>
  </>);
}
