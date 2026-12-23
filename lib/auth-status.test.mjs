import test from "node:test";
import assert from "node:assert/strict";
import { resolveAuthEmail } from "./auth-status.js";
test("header keeps server session when client check is transiently null", () => {
  assert.equal(resolveAuthEmail("op@example.com", null), "op@example.com");
  assert.equal(resolveAuthEmail(null, "op@example.com"), "op@example.com");
  assert.equal(resolveAuthEmail("op@example.com", null, { signedOut: true }), null);
  assert.equal(resolveAuthEmail(null, null), null);
});
