"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Paperclip, Share2, X } from "lucide-react";
import { STAGES, startupSchema, MAX_DECK_BYTES, DECK_TYPES, type StartupInput } from "@/lib/validation/schemas";
import { submitStartup, type ActionResult } from "@/lib/actions/public";
import { SubmissionResult } from "@/components/ui/primitives";
import { OFFICIAL } from "@/data/links";

const SKILL_SUGGESTIONS = ["Tech / development", "Design", "Marketing", "Sales", "Finance", "Operations", "Content", "Research"];

export function StartupForm() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const [skillDraft, setSkillDraft] = useState("");
  const [deck, setDeck] = useState<File | null>(null);
  const [deckErr, setDeckErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { register, handleSubmit, setValue, watch, formState: { errors }, setError, reset } = useForm<StartupInput>({
    resolver: zodResolver(startupSchema),
    defaultValues: { skills: [], stage: "Idea" } as Partial<StartupInput>,
  });
  const skills = watch("skills") ?? [];
  const values = watch();

  const addSkill = (s: string) => {
    const v = s.trim();
    if (!v || skills.includes(v) || skills.length >= 12) return;
    setValue("skills", [...skills, v], { shouldValidate: true });
    setSkillDraft("");
  };

  const onSubmit = (d: StartupInput) => {
    const fd = new FormData();
    Object.entries(d).forEach(([k, v]) => fd.set(k, k === "skills" ? JSON.stringify(v) : String(v)));
    fd.set("website", (document.getElementById("bl-website") as HTMLInputElement)?.value ?? "");
    if (deck) fd.set("deck", deck);
    start(async () => {
      const r = await submitStartup(fd);
      setResult(r);
      if (r.status === "invalid") Object.entries(r.fieldErrors).forEach(([k, m]) => (k === "deck" ? setDeckErr(m) : setError(k as keyof StartupInput, { message: m })));
    });
  };

  const summary = `🚀 ${values.projectName || "Our project"} (${values.stage || "Idea"})\nProblem: ${values.problem || ""}\nSolution: ${values.solution || ""}\nFor: ${values.audience || ""}\nLooking for: ${(skills ?? []).join(", ")}\n\n— shared from InteractUp Build Lab`;

  if (result?.status === "ok" || result?.status === "not-configured") {
    return (
      <div className="space-y-6">
        <SubmissionResult result={result} fallback={{ label: "Submit on the official pitch form", href: OFFICIAL.pitchDeckForm }} onReset={result.status === "ok" ? () => { reset(); setDeck(null); setResult(null); } : undefined} />
        <div className="card p-6">
          <h3 className="font-display text-lg font-semibold">Your pitch summary</h3>
          <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-void/60 p-4 font-sans text-sm text-star/85">{summary}</pre>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-ghost !py-2 !text-sm" onClick={async () => { await navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}{copied ? "Copied" : "Copy summary"}</button>
            <a className="btn btn-ghost !py-2 !text-sm" href={`https://wa.me/?text=${encodeURIComponent(summary)}`} target="_blank" rel="noopener noreferrer"><Share2 className="h-4 w-4" aria-hidden /> Share</a>
            {result.status === "not-configured" && <button className="btn btn-ghost !py-2 !text-sm" onClick={() => setResult(null)}>Back to form</button>}
          </div>
        </div>
      </div>
    );
  }

  const F = ({ id, label, children, hint }: { id: keyof StartupInput; label: string; children: React.ReactNode; hint?: string }) => (
    <div>
      <label htmlFor={`bl-${id}`} className="field-label">{label}</label>
      {children}
      {errors[id] ? <p id={`bl-${id}-err`} className="field-error">{String(errors[id]?.message)}</p> : hint ? <p className="mt-1 text-xs text-slate">{hint}</p> : null}
    </div>
  );
  const aria = (id: keyof StartupInput) => ({ id: `bl-${id}`, "aria-invalid": !!errors[id], "aria-describedby": errors[id] ? `bl-${id}-err` : undefined });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-5 p-6 sm:p-8">
      <div className="hidden" aria-hidden><label>Website<input id="bl-website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="grid gap-5 sm:grid-cols-2">
        {F({ id: "name", label: "Your name", children: <input className="field" autoComplete="name" {...aria("name")} {...register("name")} /> })}
        {F({ id: "email", label: "Email", children: <input className="field" type="email" autoComplete="email" {...aria("email")} {...register("email")} /> })}
      </div>
      <div className="grid gap-5 sm:grid-cols-[1.5fr_1fr]">
        {F({ id: "projectName", label: "Project name", children: <input className="field" {...aria("projectName")} {...register("projectName")} /> })}
        {F({ id: "stage", label: "Stage", children: <select className="field" {...aria("stage")} {...register("stage")}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select> })}
      </div>
      {F({ id: "problem", label: "Problem — who has it and why it hurts", children: <textarea rows={3} className="field" {...aria("problem")} {...register("problem")} /> })}
      {F({ id: "solution", label: "Proposed solution", children: <textarea rows={3} className="field" {...aria("solution")} {...register("solution")} /> })}
      {F({ id: "audience", label: "Target audience", children: <input className="field" {...aria("audience")} {...register("audience")} />, hint: "e.g. first-year engineering students in tier-2 cities" })}
      <div>
        <label htmlFor="bl-skill" className="field-label">Skills you need</label>
        <div className="flex gap-2">
          <input id="bl-skill" className="field" value={skillDraft} onChange={(e) => setSkillDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(skillDraft); } }} placeholder="Type a skill and press Enter" aria-invalid={!!errors.skills} aria-describedby={errors.skills ? "bl-skills-err" : undefined} />
          <button type="button" className="btn btn-ghost" onClick={() => addSkill(skillDraft)}>Add</button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {skills.map((s) => <button type="button" key={s} className="chip on" onClick={() => setValue("skills", skills.filter((x) => x !== s), { shouldValidate: true })} aria-label={`Remove ${s}`}>{s} <X className="h-3 w-3" aria-hidden /></button>)}
          {SKILL_SUGGESTIONS.filter((s) => !skills.includes(s)).map((s) => <button type="button" key={s} className="chip hover:text-star" onClick={() => addSkill(s)}>+ {s}</button>)}
        </div>
        {errors.skills && <p id="bl-skills-err" className="field-error">{String(errors.skills.message)}</p>}
      </div>
      {F({ id: "collaborators", label: "Desired collaborators", children: <textarea rows={2} className="field" {...aria("collaborators")} {...register("collaborators")} />, hint: "Who would complete your team? e.g. a technical co-founder with React experience" })}
      {F({ id: "pitch", label: "Your pitch, in a few lines", children: <textarea rows={3} className="field" {...aria("pitch")} {...register("pitch")} /> })}
      <div>
        <span className="field-label">Pitch deck (optional · PDF or PowerPoint · up to 10 MB)</span>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line px-4 py-3 text-sm hover:border-cyan">
          <Paperclip className="h-4 w-4 text-slate" aria-hidden />
          <span className="flex-1 truncate">{deck ? `${deck.name} · ${(deck.size / 1e6).toFixed(1)} MB` : "Choose a file"}</span>
          <input type="file" className="sr-only" accept=".pdf,.ppt,.pptx" onChange={(e) => {
            const f = e.target.files?.[0] ?? null; setDeckErr(null);
            if (f && f.size > MAX_DECK_BYTES) { setDeckErr("Pitch deck must be 10 MB or smaller"); return; }
            if (f && !DECK_TYPES.includes(f.type)) { setDeckErr("Upload a PDF or PowerPoint file"); return; }
            setDeck(f);
          }} />
        </label>
        {deckErr && <p className="field-error" role="alert">{deckErr}</p>}
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 accent-[#38D9F5]" {...register("consent")} aria-invalid={!!errors.consent} />
        <span>InteractUp may store this submission and contact me about co-founder matching and venture pitching.{errors.consent && <span className="field-error block">{String(errors.consent.message)}</span>}</span>
      </label>
      {result?.status === "error" && <SubmissionResult result={result} fallback={{ label: "Use the official pitch form", href: OFFICIAL.pitchDeckForm }} />}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Submitting…" : "Submit startup idea"}</button>
    </form>
  );
}
