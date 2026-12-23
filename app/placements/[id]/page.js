"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { money, fmtDate, fmtDateTime, daysOverdue, pct, num, PAYMENT_LABELS } from "@/lib/format.js";
import {
  deliverableState, deliverableProgress, riskFlags, performance, benchmarks,
  pricingHelper, renewalSignals, evidenceTimeline, chaseSequence,
} from "@/lib/insights.js";
import PricingHelper from "@/app/components/PricingHelper.js";
import TermsPanel from "@/app/components/TermsPanel.js";

export default function PlacementDetail({ params }) {
  const [id, setId] = useState(null);
  const [p, setP] = useState(null);
  const [all, setAll] = useState([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [draftLabel, setDraftLabel] = useState("");
  const [busy, setBusy] = useState("");
  const [clickValue, setClickValue] = useState(3);
  const [settings, setSettings] = useState(null);
  const [sync, setSync] = useState(null);
  useEffect(() => { fetch("/api/settings").then(r=>r.json()).then(d=>setSettings(d.settings)).catch(()=>{}); }, []);

  useEffect(() => { params.then(({ id }) => setId(id)); }, [params]);
  useEffect(() => { if (id) load(); }, [id]);
  async function load() {
    const [res, listRes] = await Promise.all([fetch(`/api/placements/${id}`), fetch("/api/placements")]);
    const json = await res.json().catch(() => ({}));
    if (res.ok) { setP(json.placement); if (json.publicSync) setSync(json.publicSync); }
    else setError(json.error || "Not found");
    if (listRes.ok) setAll((await listRes.json()).placements || []);
  }
  async function act(name, fn, reload = true) {
    setBusy(name); setError(""); setMsg("");
    try { await fn(); if (reload) await load(); } catch (e) { setError(String(e.message || e)); }
    setBusy("");
  }
  async function patch(body, successMsg) {
    const res = await fetch(`/api/placements/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error("Update failed");
    if (successMsg) setMsg(successMsg);
  }
  async function loadDraft(url, label) {
    const res = await fetch(url);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Draft failed");
    setDraft(json.body); setDraftLabel(label);
  }

  const derived = useMemo(() => {
    if (!p) return {};
    return {
      prog: deliverableProgress(p), flags: riskFlags(p), perf: performance(p),
      bench: benchmarks(all, p.id), renewal: renewalSignals(p, all),
      timeline: evidenceTimeline(p), chase: chaseSequence(p),
    };
  }, [p, all]);

  if (error && !p) return <><p className="error">{error}</p><p><Link href="/dashboard">Back to the desk</Link></p></>;
  if (!p) return <p className="muted">Loading placement...</p>;

  const { prog, flags, perf, bench, renewal, timeline, chase } = derived;
  const proofUrl = typeof window !== "undefined" ? `${window.location.origin}/proof/${p.publicSlug}` : `/proof/${p.publicSlug}`;
  const overdue = daysOverdue(p);
  const pricing = perf ? pricingHelper({
    recipients: perf.recipients, openRate: perf.openRate, clickRate: perf.clickRate,
    slotType: p.slotType, currentPrice: p.priceCents / 100,
  }) : null;

  return (
    <>
      <p className="eyebrow">Placement {p.demo && "· demo data"} · {p.status}</p>
      <h1>{p.sponsorName}</h1>
      <p className="lede">
        {p.slotType} in &ldquo;{p.issueTitle}&rdquo;, {fmtDate(p.publishDate)}. {money(p.priceCents, p.currency)}{" "}
        <span className={`tag tag-${p.paymentStatus}`}>{PAYMENT_LABELS[p.paymentStatus]}</span>
        {overdue > 0 && <span style={{ color: "var(--red)" }}> {overdue} days overdue</span>}
      </p>
      {msg && <p className="notice">{msg}</p>}
      {error && <p className="error">{error}</p>}
      {flags.length > 0 && (
        <div className="alert-box" role="alert">
          <b>{flags.length} risk flag{flags.length > 1 ? "s" : ""}.</b>{" "}
          {flags.map((f) => f.text).join(". ")}.
        </div>
      )}
      <nav className="anchor-nav no-print" aria-label="Placement sections">
        <a href="#deliverables">Deliverables</a><a href="#evidence">Evidence vault</a>
        <a href="#performance">Performance</a><a href="#pricing">Pricing</a>
        <a href="#money">Money</a><a href="#renewal">Renewal</a><a href="#terms">Terms</a><Link href={`/placements/${p.id}/invoice`}>Invoice</Link><Link href="/utm">Tracked link</Link>
        <Link href={`/proof/${p.publicSlug}`}>Public proof page</Link>
        <Link href={`/placements/${p.id}/report`}>Print report</Link>
      </nav>

      <div className="ledger">
        <div><b>{prog.done}/{prog.total}</b><span>Deliverables done</span></div>
        <div><b>{perf ? num(perf.opens) : "-"}</b><span>Opens{perf ? `, ${pct(perf.openRate)}` : ""}</span></div>
        <div><b>{perf ? perf.sponsorClicks : "-"}</b><span>Sponsor clicks</span></div>
        <div><b>{perf?.costPerClick ? `$${perf.costPerClick.toFixed(2)}` : "-"}</b><span>Cost per click</span></div>
        <div><b>{renewal.score}</b><span>Renewal signal, {renewal.label}</span></div>
      </div>

      <div className="section-head" id="deliverables"><h2><span className="no">01</span>Deliverables</h2><span className="small muted">{prog.percent}% complete</span></div>
      <div className="grid-main">
        <div className="card">
          <div className="progress-track" aria-label={`Deliverables ${prog.percent}% complete`}>
            <div className={`progress-fill ${prog.percent < 50 ? "bad" : prog.percent < 85 ? "warn" : ""}`} style={{ width: `${prog.percent}%` }} />
          </div>
          <div style={{ marginTop: 8 }}>
            {deliverableState(p).map((item) => (
              <label className="deliverable" key={item.key} style={{ fontWeight: 400, cursor: "pointer" }}>
                <input type="checkbox" checked={item.done} disabled={busy === item.key}
                  onChange={(e) => act(item.key, () => patch({ deliverable: item.key, done: e.target.checked }, `${item.label} ${e.target.checked ? "marked done" : "reopened"}.`))} />
                <span>
                  <b>{item.label}</b> <span className="when">{item.phase}{item.done && item.at ? ` · ${fmtDate(item.at)}` : ""}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="small muted" style={{ marginBottom: 0 }}>Ticking payment or invoice here keeps the money state in sync automatically.</p>
        </div>
        <div className="card">
          <h3>Deal facts</h3>
          <dl className="kv">
            <dt>Contact</dt><dd>{p.contactName || "Not noted"}</dd>
            <dt>Live URL</dt><dd><a href={p.liveUrl} target="_blank" rel="noreferrer">{p.liveUrl}</a></dd>
            <dt>Destination</dt><dd><a href={p.destinationUrl} target="_blank" rel="noreferrer">{p.destinationUrl}</a></dd>
            <dt>Due date</dt><dd>{fmtDate(p.dueDate)}</dd>
            <dt>Follow-up</dt><dd>{fmtDate(p.followUpDate)}</dd>
            <dt>Proof page</dt><dd className="hash">{proofUrl}</dd>
          </dl>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 0 }}>
            <button className="btn btn-secondary btn-small" onClick={async () => { try { await navigator.clipboard.writeText(proofUrl); } catch {} setMsg("Proof link copied."); }}>Copy proof link</button>
            <Link className="btn btn-secondary btn-small" href={`/proof/${p.publicSlug}`}>Open proof page</Link>
            <button className="btn btn-secondary btn-small" disabled={busy === "sync"} onClick={() => act("sync", async () => {
              const res = await fetch(`/api/placements/${id}/sync-proof`, { method: "POST" });
              const json = await res.json().catch(() => ({}));
              if (json.sync) setSync(json.sync);
              if (!res.ok || !json.sync?.ok) throw new Error(`Public proof sync failed: ${json.sync?.error || json.error || res.status}`);
              setMsg("Public proof synced and verified. Sponsors can open it signed out.");
            }, false)}>{busy === "sync" ? "Syncing..." : "Sync public proof"}</button>
          </p>
          <p className="small" role="status" style={{ marginBottom: 0 }}>
            {sync
              ? sync.ok
                ? <span>Public proof status: <b>synced{sync.verified ? " and verified signed out" : ""}</b> ({sync.status}).</span>
                : <span className="error-inline">Public proof status: sync failed. {sync.error}</span>
              : <span className="muted">Public proof status: checking on load. Use Sync public proof to force a refresh.</span>}
          </p>
          <form style={{ marginTop: 16 }} onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.target).entries());
            act("meta", () => patch({ contactName: data.contactName, followUpDate: data.followUpDate || null, notes: data.notes }, "Placement details saved."));
          }}>
            <div className="field"><label htmlFor="f-contactName">Sponsor contact</label><input id="f-contactName" name="contactName" defaultValue={p.contactName} /></div>
            <div className="field"><label htmlFor="f-followUpDate">Next follow-up date</label><input id="f-followUpDate" name="followUpDate" type="date" defaultValue={p.followUpDate || ""} /></div>
            <div className="field"><label htmlFor="f-notes">Operator notes (never public)</label><textarea id="f-notes" name="notes" rows="2" defaultValue={p.notes} /></div>
            <button className="btn btn-secondary btn-small" disabled={busy === "meta"}>Save details</button>
          </form>
        </div>
      </div>

      <div className="section-head" id="evidence"><h2><span className="no">02</span>Evidence vault</h2>
        <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a className="btn btn-secondary btn-small" href={`/api/placements/${p.id}/export?format=md`}>Export report (.md)</a>
          <a className="btn btn-secondary btn-small" href={`/api/placements/${p.id}/export?format=json`}>Export evidence (.json)</a>
          <Link className="btn btn-secondary btn-small" href={`/placements/${p.id}/report`}>Print report</Link>
        </span>
      </div>
      <div className="grid-main">
        <div className="card">
          <h3>Timeline</h3>
          {timeline.length ? (
            <ol className="timeline">
              {timeline.map((e, i) => (
                <li key={i}><span className="when">{fmtDateTime(e.at)} · {e.kind}</span><b>{e.title}</b><span className="small muted">{e.detail}</span></li>
              ))}
            </ol>
          ) : <p className="muted">No evidence yet. Run a link check or record stats to start the vault.</p>}
        </div>
        <div style={{ display: "grid", gap: 14 }}>
          <div className="card">
            <h3>Link checker</h3>
            <p className="muted small">Server-side fetch with SSRF guards. Records status, sponsor and destination presence, SHA-256 hash. Full page never stored. Every run joins the history.</p>
            {p.linkCheck && <p className="small">Last check {fmtDateTime(p.linkCheck.checkedAt)} · status {p.linkCheck.httpStatus ?? "failed"} · sponsor {p.linkCheck.sponsorFound ? "found" : "not found"} · destination {p.linkCheck.destinationFound ? "found" : "not found"}
              {p.linkCheck.htmlSha256 && <><br /><span className="hash">{p.linkCheck.htmlSha256}</span></>}
              {p.linkCheck.errorMessage && <><br />{p.linkCheck.errorMessage}</>}</p>}
            <p className="small muted">{(p.linkChecks || []).length} check{(p.linkChecks || []).length === 1 ? "" : "s"} in history.</p>
            <button className="btn" disabled={busy === "check"} onClick={() => act("check", async () => {
              const res = await fetch(`/api/placements/${id}/check`, { method: "POST" });
              if (!res.ok) throw new Error("Link check failed");
              setMsg("Link check recorded in evidence vault.");
            })}>{busy === "check" ? "Checking..." : "Run link check"}</button>
          </div>
          <div className="card">
            <h3>Screenshot evidence</h3>
            <p className="muted small">PNG, JPEG, or WebP, 500 KB maximum. Stored inline at MVP scale, no separate storage bill.</p>
            {p.screenshot && <img className="shot" src={p.screenshot.dataUrl} alt={p.screenshot.caption || `Screenshot evidence of the ${p.sponsorName} placement`} loading="lazy" decoding="async" />}
            <label htmlFor="f-screenshot">Upload screenshot</label>
            <input id="f-screenshot" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => {
              const file = e.target.files[0]; if (!file) return;
              if (file.size > 500 * 1024) { setError("Screenshot must be 500 KB or smaller. Compress it first."); return; }
              const reader = new FileReader();
              reader.onload = () => act("shot", async () => {
                const res = await fetch(`/api/placements/${id}/screenshot`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ dataUrl: reader.result, caption: `${p.sponsorName} placement screenshot` }) });
                const json = await res.json(); if (!res.ok) throw new Error(json.error || "Upload failed");
                setMsg("Screenshot attached to evidence vault.");
              });
              reader.readAsDataURL(file);
            }} />
          </div>
          <form className="card" onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.target).entries());
            act("stats", async () => {
              const res = await fetch(`/api/placements/${id}/stats`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
              const json = await res.json(); if (!res.ok) throw new Error(json.error || "Could not save stats");
              setMsg("Stats snapshot recorded as self-reported.");
            });
          }}>
            <h3>Stats snapshot</h3>
            <p className="muted small">Each save adds a dated snapshot. {(p.statsHistory || []).length} recorded so far.</p>
            <div className="two">
              <div className="field"><label htmlFor="f-recipients">Recipients</label><input id="f-recipients" name="recipients" type="number" min="0" required defaultValue={p.stats?.recipients ?? ""} /></div>
              <div className="field"><label htmlFor="f-opens">Opens</label><input id="f-opens" name="opens" type="number" min="0" required defaultValue={p.stats?.opens ?? ""} /></div>
              <div className="field"><label htmlFor="f-views">Total views</label><input id="f-views" name="views" type="number" min="0" required defaultValue={p.stats?.views ?? ""} /></div>
              <div className="field"><label htmlFor="f-sponsorClicks">Sponsor link clicks</label><input id="f-sponsorClicks" name="sponsorClicks" type="number" min="0" required defaultValue={p.stats?.sponsorClicks ?? ""} /></div>
            </div>
            <div className="field"><label htmlFor="f-sourceLabel">Source note</label><input id="f-sourceLabel" name="sourceLabel" defaultValue={p.stats?.sourceLabel || "Self-reported from newsletter dashboard"} /></div>
            <button className="btn" disabled={busy === "stats"}>Save stats snapshot</button>
          </form>
        </div>
      </div>

      <div className="section-head" id="performance"><h2><span className="no">03</span>Performance intelligence</h2><span className="small muted">Self-reported, benchmarked against your own placements</span></div>
      {perf ? (
        <div className="grid-main">
          <div className="card">
            <div className="ledger" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))" }}>
              <div><b>{pct(perf.openRate)}</b><span>Open rate{bench ? ` · avg ${pct(bench.openRate)}` : ""}</span></div>
              <div><b>{pct(perf.clickRate, 2)}</b><span>Click rate{bench ? ` · avg ${pct(bench.clickRate, 2)}` : ""}</span></div>
              <div><b>{perf.costPerClick ? `$${perf.costPerClick.toFixed(2)}` : "-"}</b><span>Cost per click{bench?.costPerClick ? ` · avg $${bench.costPerClick.toFixed(2)}` : ""}</span></div>
              <div><b>{perf.costPerOpen ? `$${perf.costPerOpen.toFixed(3)}` : "-"}</b><span>Cost per open</span></div>
              <div><b>{perf.cpm ? `$${perf.cpm.toFixed(2)}` : "-"}</b><span>Effective CPM</span></div>
            </div>
            {bench && (
              <div className="bars" style={{ marginTop: 16 }}>
                <div className="bar-row"><span>This placement, click rate</span>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.min(100, (perf.clickRate / Math.max(perf.clickRate, bench.clickRate)) * 100)}%` }} /></div>
                  <span className="val">{pct(perf.clickRate, 2)}</span></div>
                <div className="bar-row"><span>Your average, {bench.count} placements</span>
                  <div className="bar-track"><div className="bar-fill ink" style={{ width: `${Math.min(100, (bench.clickRate / Math.max(perf.clickRate, bench.clickRate)) * 100)}%` }} /></div>
                  <span className="val">{pct(bench.clickRate, 2)}</span></div>
              </div>
            )}
            <p className="small muted" style={{ marginBottom: 0 }}>Source: {perf.sourceLabel}, recorded {fmtDateTime(perf.recordedAt)}. Benchmarks exclude this placement.</p>
          </div>
          <div className="card">
            <h3>Sponsor ROI estimate</h3>
            <p className="muted small">A click is worth what the sponsor can turn it into. Pick an assumption, see the multiple. Estimate only, labelled as such.</p>
            <div className="field">
              <label htmlFor="f-clickValue">Assumed value per sponsor click: ${clickValue}</label>
              <input id="f-clickValue" type="range" min="1" max="10" step="0.5" value={clickValue} onChange={(e) => setClickValue(Number(e.target.value))} />
            </div>
            <p style={{ margin: 0 }}>
              <span className="score-dial">{perf.roiAtClickValue(clickValue)?.toFixed(1)}x</span>{" "}
              <span className="muted">estimated return on {money(p.priceCents, p.currency)} if each of {perf.sponsorClicks} clicks is worth ${clickValue}.</span>
            </p>
          </div>
        </div>
      ) : <div className="empty"><b>No stats yet.</b><p className="small" style={{ marginBottom: 0 }}>Record a stats snapshot in the evidence vault and performance intelligence switches on.</p></div>}

      <div className="section-head" id="pricing"><h2><span className="no">04</span>Pricing check</h2><Link href="/pricing">Full pricing helper</Link></div>
      {pricing ? (
        <>
          <div className="card" style={{ marginBottom: 14 }}>
            <p style={{ margin: 0 }}>
              <span className={`tag ${pricing.verdict?.label === "Fairly priced" ? "tag-paid" : pricing.verdict?.label === "Priced under" ? "tag-overdue" : "tag-unpaid"}`}>{pricing.verdict?.label}</span>{" "}
              Charged {money(p.priceCents, p.currency)}. Suggested for this audience and slot: <b>${pricing.suggested.low} to ${pricing.suggested.high}</b>, ask ${pricing.suggested.mid}. {pricing.verdict?.text}
            </p>
          </div>
          <PricingHelper compact defaults={{ recipients: perf.recipients, openRate: Math.round(perf.openRate * 10) / 10, clickRate: Math.round(perf.clickRate * 10) / 10, slotType: p.slotType, currentPrice: p.priceCents / 100 }} />
        </>
      ) : <PricingHelper compact defaults={{ slotType: p.slotType, currentPrice: p.priceCents / 100 }} />}

      <div className="section-head" id="money"><h2><span className="no">05</span>Money</h2><Link href="/money">Money view</Link></div>
      <div className="grid-main">
        <div className="card">
          <h3>Payment state</h3>
          <form onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.target).entries());
            act("pay", () => patch({ paymentStatus: data.paymentStatus, dueDate: data.dueDate || null, showPrice: data.showPrice === "on" }, "Payment state updated."));
          }}>
            <div className="two">
              <div className="field"><label htmlFor="f-paymentStatus">Status</label>
                <select id="f-paymentStatus" name="paymentStatus" defaultValue={p.paymentStatus}>
                  {Object.entries(PAYMENT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select></div>
              <div className="field"><label htmlFor="f-dueDate">Payment due date</label><input id="f-dueDate" name="dueDate" type="date" defaultValue={p.dueDate || ""} /></div>
            </div>
            <div className="field"><label style={{ fontWeight: 400 }}><input type="checkbox" name="showPrice" defaultChecked={p.showPrice} /> Show price and payment status on the public proof page</label></div>
            <button className="btn btn-secondary" disabled={busy === "pay"}>Save payment state</button>
          </form>
          <p className="small muted" style={{ marginBottom: 0 }}>
            {p.paymentStatus === "paid" ? "Collected. Renewal ask is the next money move." : overdue > 0 ? `${overdue} days overdue. Work the chase sequence, oldest step first.` : `Due ${fmtDate(p.dueDate)}. Reminder draft is ready before it slips.`}
          </p>
        </div>
        <div className="card">
          <h3>Chase sequence</h3>
          {chase.length ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {chase.map((step, i) => (
                <button key={step.label} type="button" className="btn btn-secondary btn-small" disabled={busy === `chase-${i}`}
                  aria-pressed={draftLabel === step.label}
                  onClick={() => act(`chase-${i}`, () => loadDraft(`/api/placements/${id}/renewal?kind=chase&step=${i}`, step.label))}>
                  {step.label} · {fmtDate(step.date)}{step.state === "due" ? " · due" : step.state === "today" ? " · today" : ""}
                </button>
              ))}
            </div>
          ) : <p className="muted small">Set a due date to generate the dated chase sequence.</p>}
        </div>
      </div>

      <div className="section-head" id="renewal"><h2><span className="no">06</span>Renewal engine</h2>
        <span className="small muted">{renewal.nextSlot ? `Next open ${p.slotType}: week of ${renewal.nextSlot.weekLabel}` : "No open slot in next 8 weeks"}</span></div>
      <div className="grid-main">
        <div className="card">
          <p className="eyebrow">Renewal signal</p>
          <p style={{ margin: "6px 0" }}><span className="score-dial">{renewal.score}</span> <b>{renewal.label}</b></p>
          <div className="progress-track" aria-label={`Renewal signal ${renewal.score} of 100`}>
            <div className={`progress-fill ${renewal.score < 40 ? "bad" : renewal.score < 65 ? "warn" : ""}`} style={{ width: `${renewal.score}%` }} />
          </div>
          <ul className="checklist" style={{ marginTop: 10 }}>
            {renewal.signals.map((s, i) => (
              <li key={i}><span><span className={`tag ${s.good ? "tag-paid" : "tag-medium"}`}>{s.good ? "For" : "Against"}</span> {s.text}</span></li>
            ))}
          </ul>
          <p className="small muted" style={{ marginBottom: 0 }}>Scored from your own benchmarks, payment behaviour, deliverables, and verified proof. No black box.</p>
        </div>
        <div className="card">
          <h3>Pitch drafts</h3>
          <p className="muted small">Generated from the recorded results and the real next open slot. Deterministic, no AI service.</p>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[["short", "Short"], ["warm", "Warm"], ["scarcity", "Scarcity"], ["firm", "Firm payment"]].map(([tone, label]) => (
              <button key={tone} type="button" className="btn btn-secondary btn-small" disabled={busy === tone}
                aria-pressed={draftLabel === label}
                onClick={() => act(tone, () => loadDraft(`/api/placements/${id}/renewal?tone=${tone}`, label))}>
                {label} draft
              </button>
            ))}
          </p>
        </div>
      </div>

      <div className="section-head" id="terms"><h2><span className="no">07</span>Contract and terms</h2><Link href={`/placements/${p.id}/invoice`}>Open printable invoice</Link></div>
      <div className="card">{settings ? <TermsPanel placement={p} settings={settings} /> : <p className="muted">Loading terms...</p>}</div>

      {draft && (
        <div className="card" style={{ marginTop: 14 }}>
          <h3>{draftLabel} draft</h3>
          <pre className="draft">{draft}</pre>
          <p style={{ marginBottom: 0 }}>
            <button type="button" className="btn btn-small" onClick={async () => { try { await navigator.clipboard.writeText(draft); } catch {} setMsg("Draft copied."); }}>Copy draft</button>
          </p>
        </div>
      )}
    </>
  );
}
