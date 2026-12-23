import Link from "next/link";
import { notFound } from "next/navigation";
import { loadWorkspace } from "@/lib/server-data.js";
import { invoiceFor, paymentRequest } from "@/lib/v3.js";
import { moneyExact, fmtDate, PAYMENT_LABELS } from "@/lib/format.js";
import CopyButton from "../../../components/CopyButton.js";
import Logo from "../../../components/Logo.js";
import { privateMetadata } from "@/lib/seo.js";
export const dynamic = "force-dynamic";
export const metadata = privateMetadata("Sponsor invoice", "/placements");
export default async function Invoice({ params }) {
  const { id } = await params;
  const { db } = await loadWorkspace({ protected: true, next: "/dashboard" });
  const p = db.placements.find((x) => x.id === id); if (!p) notFound();
  const s = db.settings; const inv = invoiceFor(p, s);
  return (<div className="invoice-sheet">
    <div className="btn-row no-print" style={{ justifyContent: "space-between" }}>
      <Link href={`/placements/${p.id}`}>Back to placement</Link>
      <span className="btn-row"><CopyButton label="Copy payment request" text={paymentRequest(p, s)} />
      <CopyButton label="Copy invoice number" text={inv.number} /></span>
    </div>
    <div className="doc-brand"><Logo compact markSize={32} /></div>
    <div className="invoice-head">
      <div><p className="eyebrow">Invoice</p><h1 style={{ margin: "4px 0" }}>{inv.number}</h1>
      <p className="muted" style={{ margin: 0 }}>{s.newsletterName} · operated by {s.operatorName}</p></div>
      <span className={`tag tag-${p.paymentStatus}`}>{PAYMENT_LABELS[p.paymentStatus]}</span>
    </div>
    <div className="grid-2" style={{ margin: "20px 0" }}>
      <div><p className="eyebrow">Billed to</p><p><b>{p.sponsorName}</b><br />{p.contactName || "Sponsor contact"}</p></div>
      <div><p className="eyebrow">Dates</p><p>Issued {fmtDate(inv.issued)}<br />Due <b>{fmtDate(inv.due)}</b><br />Published {fmtDate(p.publishDate)}</p></div>
    </div>
    <div className="table-wrap"><table className="mini-table"><thead><tr><th>Description</th><th className="num">Amount</th></tr></thead>
      <tbody>{inv.lines.map((l) => <tr key={l.desc}><td>{l.desc}<br /><span className="small muted">Includes public proof page, verified link checks, opens and clicks report.</span></td>
      <td className="num">{moneyExact(l.amountCents, p.currency)}</td></tr>)}
      <tr className="invoice-total"><td>Total due</td><td className="num">{moneyExact(inv.totalCents, p.currency)}</td></tr></tbody></table></div>
    <div className="section-head"><h2>Terms</h2></div>
    <p>{inv.terms}</p>
    <p className="small muted">Proof page: <Link href={`/proof/${p.publicSlug}`}>/proof/{p.publicSlug}</Link>. Payment status here syncs with the placement desk: mark payment received there and this invoice shows Paid. Print this page for a clean PDF copy.</p>
  </div>);
}
