"use client";
import { useState } from "react";
import Link from "next/link";
import { money, fmtDate, daysOverdue, PAYMENT_LABELS } from "@/lib/format.js";
import { chaseSequence } from "@/lib/insights.js";

// Payment chase queue: pick a sponsor, pick a step, get the dated draft.
export default function ChasePanel({ placements }) {
  const queue = placements.filter((p) => p.paymentStatus !== "paid");
  const [selectedId, setSelectedId] = useState(queue[0]?.id || "");
  const [draft, setDraft] = useState("");
  const [stepLabel, setStepLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const selected = queue.find((p) => p.id === selectedId);
  async function loadDraft(step) {
    if (!selected) return;
    setBusy(true); setMsg(""); setErr("");
    const res = await fetch(`/api/placements/${selected.id}/renewal?kind=chase&step=${step}`);
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) { setDraft(json.body); setStepLabel(json.step?.label || ""); }
    else setErr(json.error || "Draft failed");
  }
  if (!queue.length) return <div className="empty"><b>Nothing to chase.</b><p className="small" style={{ marginBottom: 0 }}>Every placement is paid. This is the goal state.</p></div>;
  return (
    <div className="card">
      <h3>Chase queue</h3>
      <p className="muted small">Five dated steps per sponsor, from friendly reminder to final notice. Drafts use the real numbers and proof.</p>
      <div className="field">
        <label htmlFor="chase-sponsor">Sponsor to chase</label>
        <select id="chase-sponsor" value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setDraft(""); }}>
          {queue.map((p) => (
            <option key={p.id} value={p.id}>
              {p.sponsorName} · {money(p.priceCents, p.currency)} · {PAYMENT_LABELS[p.paymentStatus]}{daysOverdue(p) ? ` · ${daysOverdue(p)}d overdue` : ""}
            </option>
          ))}
        </select>
      </div>
      {selected && (
        <>
          <p className="small muted">Due {fmtDate(selected.dueDate)} · <Link href={`/placements/${selected.id}`}>Open placement</Link> · <Link href={`/proof/${selected.publicSlug}`}>Proof page</Link></p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {chaseSequence(selected).map((step, i) => (
              <button key={step.label} type="button" className="btn btn-secondary btn-small" disabled={busy}
                aria-pressed={stepLabel === step.label} onClick={() => loadDraft(i)}>
                {step.label} · {fmtDate(step.date)}{step.state === "due" ? " · due" : step.state === "today" ? " · today" : ""}
              </button>
            ))}
          </div>
        </>
      )}
      {err && <p className="error" style={{ marginTop: 12 }}>{err}</p>}
      {draft && (
        <>
          <pre className="draft">{draft}</pre>
          <p style={{ marginBottom: 0 }}>
            <button type="button" className="btn btn-small" onClick={async () => { try { await navigator.clipboard.writeText(draft); } catch {} setMsg("Chase draft copied."); }}>Copy chase draft</button>
          </p>
        </>
      )}
      {msg && draft && <p className="notice" style={{ marginTop: 12 }}>{msg}</p>}
    </div>
  );
}
