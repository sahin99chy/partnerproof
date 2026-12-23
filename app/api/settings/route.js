import { NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/store.js";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ settings: getSettings() }); }
export async function PATCH(req) {
  const b = await req.json().catch(() => ({}));
  const patch = {};
  for (const k of ["newsletterName","operatorName","tagline","cadence","paymentTerms","segmentNotes"]) if (typeof b[k] === "string") patch[k] = b[k].slice(0, 600);
  if (b.subscribers !== undefined) patch.subscribers = Math.max(0, Math.round(Number(b.subscribers) || 0));
  if (b.avgOpenRate !== undefined) patch.avgOpenRate = Math.min(100, Math.max(0, Number(b.avgOpenRate) || 0));
  if (b.rates) { patch.rates = {}; for (const k of ["dedicated","top","spotlight","footer"]) if (b.rates[k] !== undefined) patch.rates[k] = Math.max(0, Math.round(Number(b.rates[k]) * 100)); }
  if (b.onboarding) patch.onboarding = b.onboarding;
  return NextResponse.json({ settings: updateSettings(patch) });
}
