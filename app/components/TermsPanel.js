"use client";
import { useState } from "react";
import { TERMS, agreementSummary } from "@/lib/v3.js";
import CopyButton from "./CopyButton.js";
export default function TermsPanel({ placement, settings }) {
  const [agreed, setAgreed] = useState(placement.terms || {});
  const [msg, setMsg] = useState("");
  async function toggle(k) {
    const next = { ...agreed, [k]: !agreed[k] }; setAgreed(next);
    const r = await fetch(`/api/placements/${placement.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ terms: next }) });
    setMsg(r.ok ? "Terms checklist saved." : "Save failed.");
  }
  const done = TERMS.filter(([k]) => agreed[k]).length;
  return (<div>
    <p className="small muted">{done}/{TERMS.length} agreed. Plain language, no legal fog. {msg}</p>
    <ul className="checklist">{TERMS.map(([k, label, text]) => <li key={k}>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: 0 }}>
        <input type="checkbox" checked={!!agreed[k]} onChange={() => toggle(k)} style={{ marginTop: 3 }} />
        <span><b>{label}.</b> <span className="muted">{text}</span></span></label></li>)}</ul>
    <div className="btn-row" style={{ marginTop: 12 }}><CopyButton label="Copy agreement summary" text={agreementSummary(placement, agreed, settings)} /></div>
    <pre className="draft">{agreementSummary(placement, agreed, settings)}</pre>
  </div>);
}
