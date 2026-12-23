import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser } from "@/lib/server-data.js";
import { createPlacementIn, sortPlacements } from "@/lib/workspace.js";
export const dynamic = "force-dynamic";

export async function GET() { const a=await requireApiUser(); if(!a.ok) return NextResponse.json({error:"Sign in required"},{status:401}); const {db}=await loadWorkspace({protected:true}); return NextResponse.json({ placements: sortPlacements(db) }); }

export async function POST(req) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const required = ["sponsorName", "issueTitle", "slotType", "publishDate", "liveUrl", "destinationUrl"];
  for (const f of required) if (!String(body[f] || "").trim()) return NextResponse.json({ error: `${f} is required` }, { status: 400 });
  for (const f of ["liveUrl", "destinationUrl"]) {
    try { const u = new URL(body[f]); if (!["http:", "https:"].includes(u.protocol)) throw 0; }
    catch { return NextResponse.json({ error: `${f} must be a valid http(s) URL` }, { status: 400 }); }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.publishDate)) return NextResponse.json({ error: "publishDate must be YYYY-MM-DD" }, { status: 400 });
  const price = Number(body.price);
  if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "price must be a number" }, { status: 400 });
  const { result: placement } = await mutateWorkspace((db) => createPlacementIn(db, {
    sponsorName: String(body.sponsorName).trim().slice(0, 120),
    contactName: String(body.contactName || "").trim().slice(0, 120),
    issueTitle: String(body.issueTitle).trim().slice(0, 200),
    slotType: String(body.slotType).trim().slice(0, 80),
    priceCents: Math.round(price * 100),
    currency: ["USD", "EUR", "GBP", "INR"].includes(body.currency) ? body.currency : "USD",
    publishDate: body.publishDate,
    liveUrl: body.liveUrl,
    destinationUrl: body.destinationUrl,
    status: ["booked", "published"].includes(body.status) ? body.status : "published",
    paymentStatus: ["unpaid", "invoice_sent", "paid", "overdue"].includes(body.paymentStatus) ? body.paymentStatus : "unpaid",
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate || "") ? body.dueDate : null,
    followUpDate: /^\d{4}-\d{2}-\d{2}$/.test(body.followUpDate || "") ? body.followUpDate : null,
    notes: String(body.notes || "").trim().slice(0, 500),
    showPrice: Boolean(body.showPrice),
  }));
  return NextResponse.json({ placement }, { status: 201 });
}
