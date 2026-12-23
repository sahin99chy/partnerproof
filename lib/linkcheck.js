import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";

// SSRF-guarded link checker: public http(s) only, DNS resolved and checked
// against private/reserved ranges, redirects re-validated, timeout + size caps.
// Stores metadata + SHA-256 of fetched HTML only, never the full page.

const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 6000;
const MAX_REDIRECTS = 3;

export function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 10 || a === 127 || a === 0 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return lower === "::1" || lower.startsWith("fe8") || lower.startsWith("fe9") ||
      lower.startsWith("fea") || lower.startsWith("feb") ||
      lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("::ffff:127.") ||
      lower.startsWith("::ffff:10.") || lower.startsWith("::ffff:192.168.");
  }
  return true; // unparseable: treat as unsafe
}

async function assertPublicUrl(url) {
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only http and https URLs can be checked.");
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("Local addresses cannot be checked.");
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Private addresses cannot be checked.");
    return;
  }
  const records = await dns.lookup(host, { all: true });
  if (!records.length) throw new Error("Host did not resolve.");
  for (const r of records) {
    if (isPrivateIp(r.address)) throw new Error("Host resolves to a private address.");
  }
}

export async function checkLink({ liveUrl, sponsorName, destinationUrl }) {
  const checkedAt = new Date().toISOString();
  try {
    let url = new URL(liveUrl);
    let response;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertPublicUrl(url);
      response = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "user-agent": "PartnerProof link checker (+proof verification)", accept: "text/html" },
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location || hop === MAX_REDIRECTS) break;
        url = new URL(location, url);
        continue;
      }
      break;
    }
    const reader = response.body?.getReader();
    let received = 0;
    const chunks = [];
    if (reader) {
      while (received < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
      }
      try { await reader.cancel(); } catch {}
    }
    const html = Buffer.concat(chunks).subarray(0, MAX_BYTES).toString("utf8");
    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const destHost = (() => { try { return new URL(destinationUrl).hostname; } catch { return ""; } })();
    const lower = html.toLowerCase();
    return {
      checkedAt,
      httpStatus: response.status,
      finalUrl: url.toString(),
      pageTitle: titleMatch ? titleMatch[1].trim().slice(0, 200) : null,
      sponsorFound: sponsorName ? lower.includes(sponsorName.toLowerCase()) : false,
      destinationFound: destHost ? lower.includes(destHost.toLowerCase()) : false,
      htmlSha256: crypto.createHash("sha256").update(html).digest("hex"),
      errorMessage: null,
    };
  } catch (err) {
    return {
      checkedAt, httpStatus: null, finalUrl: liveUrl, pageTitle: null,
      sponsorFound: false, destinationFound: false, htmlSha256: null,
      errorMessage: String(err?.message || err).slice(0, 300),
    };
  }
}
