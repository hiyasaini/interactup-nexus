"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { MessageCircle } from "lucide-react";
import { IMMERSION_MIN_COHORT } from "@/data/immersion";
import { institutionSchema, type InstitutionInput } from "@/lib/validation/schemas";
import { submitInstitution, type ActionResult } from "@/lib/actions/public";
import { SubmissionResult } from "@/components/ui/primitives";
import { whatsappWithText } from "@/data/links";

/* ------------------------------ Proposal ------------------------------ */
type FormIn = z.input<typeof institutionSchema>;

export function ProposalForm() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm<FormIn, unknown, InstitutionInput>({
    resolver: zodResolver(institutionSchema),
    defaultValues: { cohortSize: IMMERSION_MIN_COHORT, days: 2 },
  });
  const v = watch();
  const msg = `Hello InteractUp! University Immersion proposal request.\nInstitution: ${v.institution || "—"}\nCoordinator: ${v.coordinator || "—"}\nEmail: ${v.email || "—"}\nPhone: ${v.phone || "—"}\nCohort size: ${v.cohortSize || "—"}\nDays: ${v.days || "—"}\nPreferred month: ${v.preferredMonth || "—"}${v.notes ? `\nNotes: ${v.notes}` : ""}`;
  const wa = whatsappWithText(msg);

  if (result?.status === "ok" || result?.status === "not-configured")
    return <SubmissionResult result={result} fallback={{ label: "Continue to WhatsApp with these details", href: wa }} />;

  const e = (k: keyof FormIn) => errors[k] && <p id={`pr-${k}-err`} className="field-error">{String(errors[k]?.message)}</p>;
  const a = (k: keyof FormIn) => ({ id: `pr-${k}`, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `pr-${k}-err` : undefined });

  return (
    <form noValidate className="card space-y-5 p-6 sm:p-8" onSubmit={handleSubmit((d) => start(async () => {
      const r = await submitInstitution({ ...d, website: (document.getElementById("pr-website") as HTMLInputElement)?.value });
      setResult(r);
      if (r.status === "invalid") Object.entries(r.fieldErrors).forEach(([k, m]) => setError(k as keyof FormIn, { message: m }));
    }))}>
      <div className="hidden" aria-hidden><input id="pr-website" tabIndex={-1} autoComplete="off" /></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="pr-institution" className="field-label">University / college name</label><input className="field" autoComplete="organization" {...a("institution")} {...register("institution")} />{e("institution")}</div>
        <div><label htmlFor="pr-coordinator" className="field-label">Faculty / coordinator</label><input className="field" autoComplete="name" {...a("coordinator")} {...register("coordinator")} />{e("coordinator")}</div>
        <div><label htmlFor="pr-email" className="field-label">Official email</label><input type="email" className="field" autoComplete="email" {...a("email")} {...register("email")} />{e("email")}</div>
        <div><label htmlFor="pr-phone" className="field-label">Phone / WhatsApp</label><input type="tel" className="field" autoComplete="tel" {...a("phone")} {...register("phone")} />{e("phone")}</div>
        <div><label htmlFor="pr-cohortSize" className="field-label">Cohort size</label><input type="number" min={20} className="field" {...a("cohortSize")} {...register("cohortSize")} />{e("cohortSize")}</div>
        <div><label htmlFor="pr-days" className="field-label">Days</label><select className="field" {...a("days")} {...register("days")}>{[2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n} days</option>)}</select>{e("days")}</div>
      </div>
      <div><label htmlFor="pr-preferredMonth" className="field-label">Preferred month</label><input className="field" placeholder="e.g. February 2027" {...a("preferredMonth")} {...register("preferredMonth")} />{e("preferredMonth")}</div>
      <div><label htmlFor="pr-notes" className="field-label">Anything we should know? (optional)</label><textarea rows={3} className="field" {...a("notes")} {...register("notes")} /></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 accent-[#38D9F5]" {...register("consent")} /><span>InteractUp may store these details and contact us about a proposal.{e("consent")}</span></label>
      {result?.status === "error" && <SubmissionResult result={result} fallback={{ label: "Continue to WhatsApp", href: wa }} />}
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-primary" disabled={pending}>{pending ? "Sending…" : "Request university proposal"}</button>
        <a className="btn btn-ghost" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" aria-hidden /> Continue on WhatsApp</a>
      </div>
      <p className="text-xs text-slate">The WhatsApp button opens a chat with InteractUp&apos;s official number ({`+91 83838 48516`}) pre-filled with the details above — the same route the current official page uses.</p>
    </form>
  );
}
