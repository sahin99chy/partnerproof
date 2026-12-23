import { NextResponse } from "next/server";
import { loadWorkspace, mutateWorkspace, requireApiUser } from "@/lib/server-data.js";
export const dynamic = "force-dynamic";

// Capped at 500 KB, stored inline in the workspace JSONB document.
// No S3: connected storage would bill separately from Amplify Basic.
const MAX = 500 * 1024;
const MAGIC = [
  { mime: "image/png", test: (b) => b.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])) },
  { mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 },
  { mime: "image/webp", test: (b) => b.subarray(0,4).toString() === "RIFF" && b.subarray(8,12).toString() === "WEBP" },
];
export async function POST(req, { params }) {
  const auth = await requireApiUser();
  if (!auth.ok) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const { db } = await loadWorkspace({ protected: true });
  if (!db.placements.some((x) => x.id === id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json().catch(() => null);
  if (!body?.dataUrl?.startsWith("data:image/")) return NextResponse.json({ error: "Send an image data URL" }, { status: 400 });
  const base64 = body.dataUrl.split(",")[1] || "";
  const buf = Buffer.from(base64, "base64");
  if (!buf.length || buf.length > MAX) return NextResponse.json({ error: "Screenshot must be 500 KB or smaller" }, { status: 400 });
  const kind = MAGIC.find((m) => m.test(buf));
  if (!kind) return NextResponse.json({ error: "Only PNG, JPEG, or WebP screenshots" }, { status: 400 });
  const screenshot = { mimeType: kind.mime, sizeBytes: buf.length, dataUrl: `data:${kind.mime};base64,${base64}`, caption: String(body.caption || "Placement screenshot").slice(0,160), uploadedAt: new Date().toISOString() };
  await mutateWorkspace((db2) => { const x = db2.placements.find((y) => y.id === id); x.screenshot = screenshot; return x; });
  return NextResponse.json({ screenshot: { mimeType: kind.mime, sizeBytes: buf.length, uploadedAt: screenshot.uploadedAt } });
}
