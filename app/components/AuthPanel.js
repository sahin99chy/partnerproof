"use client";
import { useState } from "react";
import { backend, backendConfiguredClient } from "@/lib/backend-client.js";
export default function AuthPanel({ next = "/dashboard" }) {
  const [mode, setMode] = useState("signin");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!backendConfiguredClient()) return (
    <div className="card"><h2>Local demo mode</h2>
      <p className="muted">No Amplify backend env in this build, so the desk runs on seeded local data. On Amplify, sign-in appears here automatically.</p>
      <a className="btn" href="/dashboard">Open the desk</a></div>);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || ""), password = String(f.get("password") || ""), name = String(f.get("name") || "");
    const b = backend();
    const { error } = mode === "signup"
      ? await b.auth.signUp.email({ email, password, name: name || email.split("@")[0] })
      : await b.auth.signIn.email({ email, password });
    setBusy(false);
    if (error) { setMsg(error.message || error.code || "Sign-in failed. Check email and password."); return; }
    window.location.href = next.startsWith("/") ? next : "/dashboard";
  }
  return (
    <form className="card auth-card" onSubmit={submit}>
      <div className="auth-tabs" role="tablist" aria-label="Sign in or create account">
        <button type="button" className={mode === "signin" ? "btn" : "btn ghost"} onClick={() => setMode("signin")}>Sign in</button>
        <button type="button" className={mode === "signup" ? "btn" : "btn ghost"} onClick={() => setMode("signup")}>Create account</button>
      </div>
      {mode === "signup" && <label className="field">Name<input name="name" autoComplete="name" placeholder="Your name" /></label>}
      <label className="field">Email<input name="email" type="email" required autoComplete="email" placeholder="you@newsletter.com" /></label>
      <label className="field">Password<input name="password" type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="8+ characters" /></label>
      {msg && <p className="error-text" role="alert">{msg}</p>}
      <button className="btn auth-submit" disabled={busy}>{busy ? "Working..." : mode === "signup" ? "Create account and open desk" : "Sign in to desk"}</button>
      <p className="small muted">First sign-in seeds a fictional demo workspace you can edit or replace. Your data is row-level-security protected in Amplify Postgres.</p>
    </form>);
}
