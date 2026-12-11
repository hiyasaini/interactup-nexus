"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";

export function LoginForm({ defaultNext = "/member" }: { defaultNext?: string }) {
  const router = useRouter();
  const next = useSearchParams().get("next") || defaultNext;
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/member";
  const [mode, setMode] = useState<"password" | "link">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getBrowserSupabase();
    if (!sb) return;
    setBusy(true); setMsg(null);
    if (mode === "password") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      setBusy(false);
      // Same message for unknown email and wrong password — no account enumeration.
      if (error) return setMsg({ ok: false, text: "That email and password don't match an active member account." });
      router.replace(safeNext); router.refresh();
    } else {
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}` } });
      setBusy(false);
      setMsg(error && error.status !== 400 && error.status !== 422 ? { ok: false, text: "Couldn't send the link. Try again shortly." } : { ok: true, text: "If that email belongs to a member, a sign-in link is on its way." });
    }
  };

  return (
    <form onSubmit={submit} className="card space-y-5 p-7" noValidate>
      <div role="tablist" aria-label="Sign-in method" className="flex gap-2">
        <button type="button" role="tab" aria-selected={mode === "password"} className={`chip ${mode === "password" ? "on" : ""}`} onClick={() => setMode("password")}>Password</button>
        <button type="button" role="tab" aria-selected={mode === "link"} className={`chip ${mode === "link" ? "on" : ""}`} onClick={() => setMode("link")}>Email me a link</button>
      </div>
      <div><label htmlFor="lg-email" className="field-label">Email</label><input id="lg-email" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      {mode === "password" && <div><label htmlFor="lg-pw" className="field-label">Password</label><input id="lg-pw" type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></div>}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-cyan" : "text-[#ff9b8a]"}`}>{msg.text}</p>}
      <button className="btn btn-primary w-full justify-center" disabled={busy || !email || (mode === "password" && !password)}>{busy ? "Signing in…" : mode === "password" ? "Sign in" : "Send sign-in link"}</button>
      <p className="text-xs text-slate">Accounts are created by InteractUp admins for committee members. There is no public sign-up.</p>
    </form>
  );
}
