"use client";
import { useMemo, useState } from "react";
import { pricingHelper } from "@/lib/insights.js";
import { SLOT_TYPES } from "@/lib/format.js";

// Interactive pricing helper: audience maths in, suggested range + verdict out.
export default function PricingHelper({ defaults = {}, compact = false }) {
  const [recipients, setRecipients] = useState(defaults.recipients ?? 9400);
  const [openRate, setOpenRate] = useState(defaults.openRate ?? 34);
  const [clickRate, setClickRate] = useState(defaults.clickRate ?? 1.8);
  const [slotType, setSlotType] = useState(defaults.slotType ?? "Mid-issue Spotlight");
  const [currentPrice, setCurrentPrice] = useState(defaults.currentPrice ?? 50);
  const result = useMemo(
    () => pricingHelper({ recipients, openRate, clickRate, slotType, currentPrice }),
    [recipients, openRate, clickRate, slotType, currentPrice]
  );
  const field = (label, value, set, props = {}) => (
    <div className="field">
      <label htmlFor={`ph-${label}`}>{label}</label>
      <input id={`ph-${label}`} type="number" value={value} onChange={(e) => set(e.target.value)} {...props} />
    </div>
  );
  return (
    <div className="card" data-testid="pricing-helper">
      <h3>Pricing helper</h3>
      <p className="muted small">What should this slot cost? Audience maths, not vibes. Adjust and watch the range move.</p>
      <div className={compact ? "two" : "three"}>
        {field("Recipients", recipients, setRecipients, { min: 0, step: 100 })}
        {field("Open rate %", openRate, setOpenRate, { min: 0, max: 100, step: 0.5 })}
        {field("Click rate % of opens", clickRate, setClickRate, { min: 0, max: 100, step: 0.1 })}
        <div className="field">
          <label htmlFor="ph-slot">Slot type</label>
          <select id="ph-slot" value={slotType} onChange={(e) => setSlotType(e.target.value)}>
            {SLOT_TYPES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {field("Current price $", currentPrice, setCurrentPrice, { min: 0, step: 5 })}
        <div className="field">
          <label>Expected result</label>
          <p className="mono" style={{ margin: "10px 0 0" }}>
            {result.expectedOpens.toLocaleString()} opens · ~{result.expectedClicks} clicks
          </p>
        </div>
      </div>
      <div className="ledger" style={{ marginTop: 6 }}>
        <div><b>${result.suggested.low}</b><span>Suggested floor</span></div>
        <div><b>${result.suggested.mid}</b><span>Ask this</span></div>
        <div><b>${result.suggested.high}</b><span>Suggested ceiling</span></div>
      </div>
      {result.verdict && (
        <p style={{ marginBottom: 0 }}>
          <span className={`tag ${result.verdict.label === "Fairly priced" ? "tag-paid" : result.verdict.label === "Priced under" ? "tag-overdue" : "tag-unpaid"}`}>{result.verdict.label}</span>{" "}
          {result.verdict.text}
        </p>
      )}
      <details style={{ marginTop: 12 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Show the reasoning</summary>
        <ul className="small muted" style={{ marginBottom: 0 }}>
          {result.reasoning.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </details>
    </div>
  );
}
