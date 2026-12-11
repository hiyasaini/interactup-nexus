"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AUDIENCES, partnerSchema, type PartnerInput } from "@/lib/validation/schemas";
import { submitPartner, type ActionResult } from "@/lib/actions/public";
import { SubmissionResult } from "@/components/ui/primitives";
import { whatsappWithText } from "@/data/links";

export function PartnerForm({ defaultAudience = "Company" }: { defaultAudience?: (typeof AUDIENCES)[number] }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const { register, handleSubmit, watch, formState: { errors }, setError, reset } = useForm<PartnerInput>({
    resolver: zodResolver(partnerSchema),
    defaultValues: { audience: defaultAudience } as Partial<PartnerInput>,
  });
  const v = watch();
  const wa = whatsappWithText(`Hi InteractUp! Partnership enquiry from ${v.name || "—"}${v.organisation ? ` (${v.organisation})` : ""}, ${v.audience}. Interest: ${v.interest || "—"}. ${v.message || ""}`);

  if (result?.status === "ok" || result?.status === "not-configured")
    return <SubmissionResult result={result} fallback={{ label: "Send the same enquiry on WhatsApp", href: wa }} onReset={() => { reset(); setResult(null); }} />;

  const err = (k: keyof PartnerInput) => errors[k] && <p id={`pf-${k}-err`} className="field-error">{String(errors[k]?.message)}</p>;
  const a = (k: keyof PartnerInput) => ({ id: `pf-${k}`, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `pf-${k}-err` : undefined });

  return (
    <form noValidate className="card space-y-5 p-6 sm:p-8" onSubmit={handleSubmit((d) => start(async () => {
      const r = await submitPartner({ ...d, website: (document.getElementById("pf-website") as HTMLInputElement)?.value });
      setResult(r);
      if (r.status === "invalid") Object.entries(r.fieldErrors).forEach(([k, m]) => setError(k as keyof PartnerInput, { message: m }));
    }))}>
      <div className="hidden" aria-hidden><input id="pf-website" tabIndex={-1} autoComplete="off" /></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="pf-audience" className="field-label">I am a…</label><select className="field" {...a("audience")} {...register("audience")}>{AUDIENCES.map((x) => <option key={x}>{x}</option>)}</select></div>
        <div><label htmlFor="pf-interest" className="field-label">Area of interest</label><input className="field" placeholder="e.g. speaker session, sponsorship" {...a("interest")} {...register("interest")} />{err("interest")}</div>
        <div><label htmlFor="pf-name" className="field-label">Name</label><input className="field" autoComplete="name" {...a("name")} {...register("name")} />{err("name")}</div>
        <div><label htmlFor="pf-organisation" className="field-label">Organisation (optional)</label><input className="field" autoComplete="organization" {...a("organisation")} {...register("organisation")} /></div>
      </div>
      <div><label htmlFor="pf-email" className="field-label">Email</label><input type="email" className="field" autoComplete="email" {...a("email")} {...register("email")} />{err("email")}</div>
      <div><label htmlFor="pf-message" className="field-label">Message</label><textarea rows={4} className="field" {...a("message")} {...register("message")} />{err("message")}</div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 accent-[#38D9F5]" {...register("consent")} /><span>InteractUp may store this enquiry and contact me about it.{err("consent")}</span></label>
      {result?.status === "error" && <SubmissionResult result={result} fallback={{ label: "Send on WhatsApp instead", href: wa }} />}
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-primary" disabled={pending}>{pending ? "Sending…" : "Send enquiry"}</button>
        <a className="btn btn-ghost" href={wa} target="_blank" rel="noopener noreferrer">Or message on WhatsApp</a>
      </div>
    </form>
  );
}
