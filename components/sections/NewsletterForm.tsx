"use client";

import { useState, useTransition } from "react";
import { subscribeNewsletter, type ActionResult } from "@/lib/actions/public";
import { SubmissionResult } from "@/components/ui/primitives";
import { OFFICIAL } from "@/data/links";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const err = result?.status === "invalid" ? result.fieldErrors.email : null;

  if (result && (result.status === "ok" || result.status === "not-configured"))
    return <div className="mt-5"><SubmissionResult result={result} fallback={{ label: "Join the official WhatsApp instead", href: OFFICIAL.whatsappCommunity }} /></div>;

  return (
    <form
      className="mt-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setResult(await subscribeNewsletter({ email })));
      }}
    >
      <label htmlFor="nl-email" className="field-label">Email</label>
      <div className="flex gap-2">
        <input id="nl-email" type="email" autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!err} aria-describedby={err ? "nl-err" : undefined} required />
        <button className="btn btn-cyan shrink-0" disabled={pending}>{pending ? "…" : "Subscribe"}</button>
      </div>
      {err && <p id="nl-err" className="field-error">{err}</p>}
      {result?.status === "error" && <div className="mt-3"><SubmissionResult result={result} /></div>}
    </form>
  );
}
