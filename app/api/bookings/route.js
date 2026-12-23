import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser, submitPublicBooking, backendConfigured } from "@/lib/server-data.js";
import { createBookingIn } from "@/lib/workspace.js";
import { SLOT_TYPES } from "@/lib/format.js";
export const dynamic = "force-dynamic";
export async function GET() { const a=await requireApiUser(); if(!a.ok) return NextResponse.json({error:"Sign in required"},{status:401}); const {db}=await loadWorkspace({protected:true}); return NextResponse.json({ bookings: db.bookings }); }
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || "");
  if (!b.company?.trim() || !b.contactName?.trim() || !emailOk || !SLOT_TYPES.includes(b.slotType) || !/^\d{4}-\d{2}-\d{2}$/.test(b.date || ""))
    return NextResponse.json({ error: "Company, contact, valid email, slot and date are required." }, { status: 400 });
  const input = { company: b.company.trim(), contactName: b.contactName.trim(), email: b.email.trim(), slotType: b.slotType, date: b.date, note: b.note || "" };
  // Public form: anon insert into public_bookings in production; local demo
  // keeps reserve/waitlist logic in the workspace document.
  const booking = backendConfigured() ? await submitPublicBooking(input)
    : (await mutateWorkspace((db) => createBookingIn(db, input))).result;
  return NextResponse.json({ booking }, { status: 201 });
}
