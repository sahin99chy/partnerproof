import { NextResponse } from "next/server";
import { backendConfigured, resolvePublicLink, mutateWorkspace } from "@/lib/server-data.js";
export const dynamic = "force-dynamic";
export async function GET(req, { params }) {
  const { code } = await params;
  if (backendConfigured()) {
    const destination = await resolvePublicLink(code);
    if (!destination) return NextResponse.json({ error: "Tracked link not found." }, { status: 404 });
    return NextResponse.redirect(destination, 302);
  }
  const { result: link } = await mutateWorkspace((db) => {
    const l = db.links.find((x) => x.code === code);
    if (l) l.clicks.push({ at: new Date().toISOString() });
    return l || null;
  });
  if (!link) return NextResponse.json({ error: "Tracked link not found." }, { status: 404 });
  return NextResponse.redirect(link.destination, 302);
}
