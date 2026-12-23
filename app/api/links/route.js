import { NextResponse } from "next/server";
import { listLinks, createLink } from "@/lib/store.js";
import { buildUtm } from "@/lib/v3.js";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ links: listLinks() }); }
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const utm = buildUtm({ destination: b.destination || "", source: b.source, medium: b.medium, campaign: b.campaign, content: b.content });
  if (!utm.ok) return NextResponse.json({ error: utm.error }, { status: 400 });
  if (!b.code?.trim()) return NextResponse.json({ error: "A short code is required." }, { status: 400 });
  const link = createLink({ code: b.code, destination: utm.url, sponsor: b.sponsor || "" });
  return NextResponse.json({ link, trackedPath: `/go/${link.code}` }, { status: 201 });
}
