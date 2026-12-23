import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser } from "@/lib/server-data.js";
import { normalize } from "@/lib/workspace.js";
export const dynamic = "force-dynamic";

const DELIVERABLE_KEYS = ["copyReceived","bannerReceived","utmLink","published","proofSent","invoiceSent","paymentReceived","renewalAsked"];

export async function GET(_req, { params }) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const { db, syncStatus } = await loadWorkspace({ protected: true });
  const p = db.placements.find((x) => x.id === id);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // loadWorkspace already healed snapshots; report this placement's result.
  const publicSync = p.demo
    ? { slug: p.publicSlug, status: "demo", verified: true, ok: true }
    : syncStatus?.proofs?.find((r) => r.slug === p.publicSlug)
      || { slug: p.publicSlug, status: "local", verified: true, ok: true };
  return NextResponse.json({ placement: p, publicSync });
}

export async function PATCH(req, { params }) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const { db: before } = await loadWorkspace({ protected: true });
  const existing = before.placements.find((x) => x.id === id);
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
  const { result: p } = await mutateWorkspace((db) => { const x = db.placements.find((y) => y.id === id);
    if (!x) return null; Object.assign(x, patch); normalize(x); return x; });
  return NextResponse.json({ placement: p });
}
