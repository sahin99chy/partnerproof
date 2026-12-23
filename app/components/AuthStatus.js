"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { backend, backendConfiguredClient } from "@/lib/backend-client.js";
import { resolveAuthEmail } from "@/lib/auth-status.js";
export default function AuthStatus({ initialEmail = null, backendConfigured = false }) {
  const [email, setEmail] = useState(initialEmail);
  const [signedOut, setSignedOut] = useState(false);
  useEffect(() => { if (backendConfiguredClient()) backend().auth.getSession()
    .then(({ data }) => setEmail((prev) => resolveAuthEmail(prev, data.session?.user?.email || null)))
    .catch(() => {}); }, []);
  if (!backendConfigured && !backendConfiguredClient()) return <span className="small muted">Demo mode</span>;
  const shown = resolveAuthEmail(email, null, { signedOut });
  if (!shown) return <Link href="/login" className="nav-cta ghost-cta">Sign in</Link>;
  return (<span className="auth-status"><span className="small muted auth-email">{shown}</span>
    <button className="btn ghost small-btn" onClick={async () => { setSignedOut(true); await backend().auth.signOut(); window.location.href = "/"; }}>Sign out</button></span>);
}
