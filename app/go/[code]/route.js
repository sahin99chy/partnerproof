import { NextResponse } from "next/server";
import { recordClick } from "@/lib/store.js";
export const dynamic = "force-dynamic";
export async function GET(req, { params }) {
  const { code } = await params;
  const link = recordClick(code);
  if (!link) return NextResponse.json({ error: "Tracked link not found." }, { status: 404 });
  return NextResponse.redirect(link.destination, 302);
}
