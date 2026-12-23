import { NextResponse } from "next/server";
import { requireApiUser, syncProofForPlacement } from "@/lib/server-data.js";
export const dynamic = "force-dynamic";

export async function POST(_req, { params }) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const sync = await syncProofForPlacement(id);
  if (!sync) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ sync }, { status: sync.ok ? 200 : 502 });
}
