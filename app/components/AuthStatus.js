"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { backend, backendConfiguredClient } from "@/lib/backend-client.js";
export default function AuthStatus() {
  const [email, setEmail] = useState(null);
  useEffect(() => { if (backendConfiguredClient()) backend().auth.getSession()
    .then(({ data }) => setEmail(data.session?.user?.email || null)).catch(() => {}); }, []);
  if (!backendConfiguredClient()) return <span className="small muted">Demo mode</span>;
  if (!email) return <Link href="/login" className="nav-cta ghost-cta">Sign in</Link>;
  return (<span className="auth-status"><span className="small muted auth-email">{email}</span>
    <button className="btn ghost small-btn" onClick={async () => { await backend().auth.signOut(); window.location.href = "/"; }}>Sign out</button></span>);
}
