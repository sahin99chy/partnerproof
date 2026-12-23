import test from "node:test";
import assert from "node:assert/strict";
import { isPrivateIp, checkLink } from "./linkcheck.js";

test("private and reserved IPs are blocked", () => {
  for (const ip of ["127.0.0.1", "10.0.0.5", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "fe80::1"]) {
    assert.equal(isPrivateIp(ip), true, ip);
  }
  for (const ip of ["8.8.8.8", "1.1.1.1", "93.184.216.34"]) assert.equal(isPrivateIp(ip), false, ip);
});

test("localhost and metadata targets are refused without fetching", async () => {
  const a = await checkLink({ liveUrl: "http://localhost:3210/", sponsorName: "x", destinationUrl: "https://example.com" });
  assert.equal(a.httpStatus, null);
  assert.match(a.errorMessage, /Local|private/i);
  const b = await checkLink({ liveUrl: "http://169.254.169.254/latest/meta-data/", sponsorName: "x", destinationUrl: "https://example.com" });
  assert.equal(b.httpStatus, null);
  assert.match(b.errorMessage, /private/i);
});

test("non-http schemes are refused", async () => {
  const r = await checkLink({ liveUrl: "file:///etc/passwd", sponsorName: "x", destinationUrl: "https://example.com" });
  assert.equal(r.httpStatus, null);
  assert.match(r.errorMessage, /http/i);
});
