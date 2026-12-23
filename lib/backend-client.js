// Browser client. Publishable key is public by design; RLS enforces access.
// sessionStore cookie lets server components read the session (SSR docs).
import { createClient } from "@aws-amplifygen3/backend-client-js";
let client;
export function backendConfiguredClient() {
  return Boolean(process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
}
export function backend() {
  if (!backendConfiguredClient()) return null;
  client ??= createClient(process.env.AMPLIFY_BACKEND_URL, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
    { auth: { sessionStore: "cookie", storageKey: "partnerproof" } });
  return client;
}
