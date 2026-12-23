"use client";
import { useState } from "react";

export default function CopyButton({ text, label = "Copy", className = "btn btn-secondary btn-small" }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={className} onClick={async () => {
      try { await navigator.clipboard.writeText(text); } catch {}
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    }}>{done ? "Copied" : label}</button>
  );
}
