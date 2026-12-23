import { NextResponse } from "next/server";
import { listBookings, createBooking } from "@/lib/store.js";
import { SLOT_TYPES } from "@/lib/format.js";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ bookings: listBookings() }); }
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || "");
  if (!b.company?.trim() || !b.contactName?.trim() || !emailOk || !SLOT_TYPES.includes(b.slotType) || !/^\d{4}-\d{2}-\d{2}$/.test(b.date || ""))
    return NextResponse.json({ error: "Company, contact, valid email, slot and date are required." }, { status: 400 });
  const booking = createBooking({ company: b.company.trim(), contactName: b.contactName.trim(), email: b.email.trim(), slotType: b.slotType, date: b.date, note: b.note || "" });
  return NextResponse.json({ booking }, { status: 201 });
}
