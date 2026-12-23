import { NextResponse } from "next/server";
import { getPlacement, updatePlacement } from "@/lib/store.js";

const DELIVERABLE_KEYS = ["copyReceived","bannerReceived","utmLink","published","proofSent","invoiceSent","paymentReceived","renewalAsked"];

export async function GET(_req, { params }) {
  const { id } = await params;
  const p = getPlacement(id);
  return p ? NextResponse.json({ placement: p }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const existing = getPlacement(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const patch = {};
  if (["unpaid", "invoice_sent", "paid", "overdue"].includes(body.paymentStatus)) patch.paymentStatus = body.paymentStatus;
  if (["booked", "published"].includes(body.status)) patch.status = body.status;
  if (typeof body.showPrice === "boolean") patch.showPrice = body.showPrice;
  for (const f of ["dueDate", "followUpDate"])
    if (body[f] === null || /^\d{4}-\d{2}-\d{2}$/.test(body[f] || "")) patch[f] = body[f];
  if (typeof body.contactName === "string") patch.contactName = body.contactName.slice(0, 120);
  if (typeof body.notes === "string") patch.notes = body.notes.slice(0, 500);
  if (body.terms && typeof body.terms === "object") patch.terms = Object.fromEntries(Object.entries(body.terms).filter(([,v]) => typeof v === "boolean"));
  // Deliverable toggle: { deliverable: "copyReceived", done: true }
  if (DELIVERABLE_KEYS.includes(body.deliverable) && typeof body.done === "boolean") {
    patch.deliverables = {
      ...existing.deliverables,
      [body.deliverable]: { done: body.done, at: body.done ? new Date().toISOString().slice(0, 10) : null },
    };
    // Keep money state honest: payment deliverable and status move together.
    if (body.deliverable === "paymentReceived" && body.done) patch.paymentStatus = "paid";
    if (body.deliverable === "invoiceSent" && body.done && existing.paymentStatus === "unpaid") patch.paymentStatus = "invoice_sent";
    if (body.deliverable === "published" && body.done) patch.status = "published";
  }
  const p = updatePlacement(id, patch);
  return NextResponse.json({ placement: p });
}
