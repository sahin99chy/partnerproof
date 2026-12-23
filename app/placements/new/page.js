"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SLOT_TYPES } from "@/lib/format.js";

function NewPlacementForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const prefillSlot = SLOT_TYPES.includes(params.get("slot")) ? params.get("slot") : "Mid-issue Spotlight";
  const prefillDate = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "") ? params.get("date") : "";
  const prefillPrice = params.get("price") || "";
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    const data = Object.fromEntries(new FormData(e.target).entries());
    data.showPrice = data.showPrice === "on";
    const res = await fetch("/api/placements", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(json.error || "Could not create placement"); return; }
    router.push(`/placements/${json.placement.id}`);
  }
  return (
    <>
      <p className="eyebrow">New placement</p>
      <h1>Record the deal</h1>
      <p className="lede">Everything a sponsor will later ask you to prove, plus the dates that stop it slipping: publish, payment due, next follow-up.</p>
      {(prefillDate || prefillPrice) && <p className="notice">Prefilled from {prefillPrice ? "the pricing helper" : "the inventory calendar"}: {prefillSlot}{prefillDate ? `, week of ${prefillDate}` : ""}{prefillPrice ? `, $${prefillPrice}` : ""}. Adjust anything before saving.</p>}
      {error && <p className="error">{error}</p>}
      <form onSubmit={submit} className="card">
        <div className="two">
          <div className="field"><label htmlFor="f-sponsorName">Sponsor name</label><input id="f-sponsorName" name="sponsorName" required placeholder="Northwind Analytics" /></div>
          <div className="field"><label htmlFor="f-contactName">Sponsor contact</label><input id="f-contactName" name="contactName" placeholder="Priya, marketing lead" /></div>
        </div>
        <div className="two">
          <div className="field"><label htmlFor="f-issueTitle">Issue title</label><input id="f-issueTitle" name="issueTitle" required placeholder="The quiet tools issue" /></div>
          <div className="field"><label htmlFor="f-slotType">Promised slot</label>
            <select id="f-slotType" name="slotType" defaultValue={prefillSlot}>{SLOT_TYPES.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        <div className="three">
          <div className="field"><label htmlFor="f-publishDate">Publish date</label><input id="f-publishDate" name="publishDate" type="date" required defaultValue={prefillDate} /></div>
          <div className="field"><label htmlFor="f-price">Price</label><input id="f-price" name="price" type="number" min="0" step="0.01" required placeholder="50" defaultValue={prefillPrice} /></div>
          <div className="field"><label htmlFor="f-currency">Currency</label><select id="f-currency" name="currency"><option>USD</option><option>EUR</option><option>GBP</option><option>INR</option></select></div>
        </div>
        <div className="field"><label htmlFor="f-liveUrl">Live issue URL</label><input id="f-liveUrl" name="liveUrl" type="url" required placeholder="https://yournewsletter.example/p/issue" /></div>
        <div className="field"><label htmlFor="f-destinationUrl">Sponsor destination URL (with UTM)</label><input id="f-destinationUrl" name="destinationUrl" type="url" required placeholder="https://sponsor.example/?utm_source=newsletter" /></div>
        <div className="three">
          <div className="field"><label htmlFor="f-status">Placement state</label>
            <select id="f-status" name="status"><option value="booked">Booked, not published</option><option value="published">Already published</option></select></div>
          <div className="field"><label htmlFor="f-paymentStatus">Payment status</label>
            <select id="f-paymentStatus" name="paymentStatus"><option value="unpaid">Unpaid</option><option value="invoice_sent">Invoice sent</option><option value="paid">Paid</option><option value="overdue">Overdue</option></select></div>
          <div className="field"><label htmlFor="f-dueDate">Payment due date</label><input id="f-dueDate" name="dueDate" type="date" /></div>
        </div>
        <div className="two">
          <div className="field"><label htmlFor="f-followUpDate">Next follow-up date</label><input id="f-followUpDate" name="followUpDate" type="date" /></div>
          <div className="field"><label htmlFor="f-notes">Operator notes (never public)</label><input id="f-notes" name="notes" placeholder="Banner promised by Tuesday" /></div>
        </div>
        <div className="field"><label style={{ fontWeight: 400 }}><input type="checkbox" name="showPrice" /> Show price and payment status on the public proof page</label></div>
        <button className="btn" disabled={busy}>{busy ? "Creating..." : "Create placement"}</button>
      </form>
    </>
  );
}

export default function NewPlacement() {
  return <Suspense fallback={<p className="muted">Loading form...</p>}><NewPlacementForm /></Suspense>;
}
