"use client";
import { useMemo, useState } from "react";
import { negotiate, buildUtm } from "@/lib/v3.js";
import { money, SLOT_TYPES } from "@/lib/format.js";
import CopyButton from "./CopyButton.js";

export function NegotiateTool({ rates }) {
  const [slot, setSlot] = useState("Mid-issue Spotlight");
  const rateMap = { "Dedicated issue": rates.dedicated, "Top placement": rates.top, "Mid-issue Spotlight": rates.spotlight, "Footer placement": rates.footer };
  const [rate, setRate] = useState(rateMap["Mid-issue Spotlight"] / 100);
  const [offer, setOffer] = useState(35);
  const r = useMemo(() => negotiate({ rateCents: Math.round(rate * 100), offerCents: Math.round(offer * 100) }), [rate, offer]);
  return (<div className="grid-main"><div className="card">
    <div className="three">
      <div className="field"><label htmlFor="ng-slot">Slot</label><select id="ng-slot" value={slot} onChange={(e) => { setSlot(e.target.value); setRate(rateMap[e.target.value] / 100); }}>
        {SLOT_TYPES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <div className="field"><label htmlFor="ng-rate">Your rate $</label><input id="ng-rate" type="number" min="1" value={rate} onChange={(e) => setRate(Number(e.target.value))} /></div>
      <div className="field"><label htmlFor="ng-offer">Sponsor offer $</label><input id="ng-offer" type="number" min="0" value={offer} onChange={(e) => setOffer(Number(e.target.value))} /></div>
    </div>
    <p className={`verdict verdict-${r.verdict === "accept" ? "ok" : r.verdict === "counter" ? "mid" : "bad"}`} role="status">
      {r.verdict === "accept" ? "Accept. Offer meets your rate." : r.verdict === "counter" ? `Counter. Gap is ${money(r.gapCents)}, floor is ${money(r.floorCents)}.` : `Walk-away zone. Offer is below your ${money(r.floorCents)} floor. Bundle or decline politely.`}
    </p>
    <h3>Counteroffer options</h3>
    {r.counters.map((c) => <div key={c.label} className="counter-row"><div><b>{c.label}</b><p className="small muted" style={{ margin: 0 }}>{c.note}</p></div><b className="num-big">{money(c.priceCents)}</b></div>)}
  </div><div className="card">
    <h3>Package bundles</h3><p className="small muted">Discount for commitment, never for begging. Unit price stays honest.</p>
    <table className="mini-table"><thead><tr><th>Placements</th><th className="num">Total</th><th className="num">Each</th><th className="num">Saved</th></tr></thead>
    <tbody>{r.bundles.map((b) => <tr key={b.n}><td>{b.n}{b.discountPct ? ` (-${b.discountPct}%)` : ""}</td><td className="num">{money(b.totalCents)}</td><td className="num">{money(b.perCents)}</td><td className="num">{b.savedCents ? money(b.savedCents) : "-"}</td></tr>)}</tbody></table>
    <p className="small muted">Walk-away floor: {money(r.floorCents)} (70% of rate). Below that, the slot is worth more unsold: it protects every future quote.</p>
    <CopyButton label="Copy counter reply" text={`Thanks for the offer. My rate for a ${slot} is ${money(Math.round(rate * 100))}, and it includes a public proof page with verified link checks and results. I can do ${money(r.counters[1].priceCents)} for this slot as a one-time goodwill, or ${money(r.bundles[1].totalCents)} for three placements (${money(r.bundles[1].perCents)} each). Which works?`} />
  </div></div>);
}

export function UtmTool({ initialLinks }) {
  const [f, setF] = useState({ destination: "https://example.com/landing", code: "", sponsor: "", campaign: "", content: "", source: "newsletter", medium: "sponsor" });
  const [links, setLinks] = useState(initialLinks); const [msg, setMsg] = useState("");
  const preview = buildUtm(f);
  async function create(e) {
    e.preventDefault();
    const r = await fetch("/api/links", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    const d = await r.json();
    if (r.ok) { setLinks((l) => [d.link, ...l]); setMsg(`Tracked link ready: /go/${d.link.code}`); }
    else setMsg(d.error || "Could not create link.");
  }
  return (<div className="grid-main"><form className="card" onSubmit={create}>
    <div className="field"><label htmlFor="utm-dest">Destination URL</label><input id="utm-dest" required value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} /></div>
    <div className="two">
      <div className="field"><label htmlFor="utm-code">Short code</label><input id="utm-code" required placeholder="loopwire-jan" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></div>
      <div className="field"><label htmlFor="utm-sponsor">Sponsor</label><input id="utm-sponsor" value={f.sponsor} onChange={(e) => setF({ ...f, sponsor: e.target.value })} /></div>
      <div className="field"><label htmlFor="utm-campaign">Campaign</label><input id="utm-campaign" placeholder="january-planning" value={f.campaign} onChange={(e) => setF({ ...f, campaign: e.target.value })} /></div>
      <div className="field"><label htmlFor="utm-content">Content</label><input id="utm-content" placeholder="spotlight" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} /></div>
    </div>
    <p className="small">{preview.ok ? <>UTM destination: <span className="hash">{preview.url}</span></> : <span className="error-inline">{preview.error}</span>}</p>
    {msg && <p className="notice" role="status">{msg}</p>}
    <button className="btn" type="submit">Create tracked link</button>
    <p className="small muted">Destination safety: http(s) only, parameters cleaned, redirect records the click locally before sending the reader on.</p>
  </form><div className="card"><h3>Click log</h3>
    {links.map((l) => <div key={l.code} className="counter-row"><div><b>/go/{l.code}</b>
      <p className="small muted" style={{ margin: 0 }}>{l.sponsor || "No sponsor"} · last click {l.clicks.length ? new Date(l.clicks.at(-1).at).toLocaleString("en-GB") : "never"}</p>
      <p className="hash" style={{ margin: 0 }}>{l.destination}</p></div>
      <div style={{ textAlign: "right" }}><b className="num-big">{l.clicks.length}</b><p className="small muted" style={{ margin: 0 }}>clicks</p>
      <a className="small" href={`/go/${l.code}`} target="_blank" rel="noreferrer">Test redirect</a></div></div>)}
    {!links.length && <p className="empty">No tracked links yet. Create the first one.</p>}
  </div></div>);
}

export function ReserveForm({ slots }) {
  const [f, setF] = useState({ company: "", contactName: "", email: "", slotType: slots[0]?.slotType || "Mid-issue Spotlight", date: slots[0]?.date || "", note: "" });
  const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  async function submit(e) {
    e.preventDefault(); setErr(""); setMsg("");
    const r = await fetch("/api/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    const d = await r.json();
    if (r.ok) setMsg(d.booking.status === "waitlist"
      ? `That slot is taken, so ${d.booking.company} is on the waitlist for ${d.booking.date}. You will be first to know if it opens.`
      : `Reserved. ${d.booking.company} holds the ${d.booking.slotType} on ${d.booking.date}. Confirmation and invoice follow by email.`);
    else setErr(d.error || "Booking failed.");
  }
  return (<form className="card" onSubmit={submit} noValidate>
    <h3>Reserve a slot</h3><p className="small muted">Taken slots join the waitlist automatically. No payment now, invoice confirms.</p>
    {err && <p className="error" role="alert">{err}</p>}{msg && <p className="notice" role="status">{msg}</p>}
    <div className="two">
      <div className="field"><label htmlFor="bk-company">Company</label><input id="bk-company" required value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></div>
      <div className="field"><label htmlFor="bk-contact">Your name</label><input id="bk-contact" required value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></div>
      <div className="field"><label htmlFor="bk-email">Work email</label><input id="bk-email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
      <div className="field"><label htmlFor="bk-slot">Slot and date</label>
        <select id="bk-slot" value={`${f.date}|${f.slotType}`} onChange={(e) => { const [date, slotType] = e.target.value.split("|"); setF({ ...f, date, slotType }); }}>
          {slots.map((s) => <option key={s.date + s.slotType} value={`${s.date}|${s.slotType}`}>{s.date} · {s.slotType}{s.taken ? " (taken, waitlist)" : ""}</option>)}
        </select></div>
    </div>
    <div className="field"><label htmlFor="bk-note">What are you launching?</label><textarea id="bk-note" rows="3" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
    <button className="btn" type="submit">Reserve interest</button>
  </form>);
}
