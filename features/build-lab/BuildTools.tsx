"use client";

import { useEffect, useState } from "react";
import { Shuffle, Check } from "lucide-react";
import { STARTUP_CHALLENGES } from "@/data/prompts";
import { STAGES } from "@/lib/validation/schemas";

export function ChallengeGenerator() {
  const [i, setI] = useState(0);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- random start on the client only
  useEffect(() => setI(Math.floor(Math.random() * STARTUP_CHALLENGES.length)), []);
  return (
    <div className="card relative overflow-hidden p-6 sm:p-8">
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-solar/20 blur-2xl" aria-hidden />
      <p className="eyebrow !text-solar">Business problem-solving challenge</p>
      <p className="mt-4 min-h-[5rem] font-display text-2xl font-semibold leading-snug" aria-live="polite">{STARTUP_CHALLENGES[i]}</p>
      <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-star/75">
        <li>Who exactly has this problem? Name one person.</li>
        <li>What do they do about it today?</li>
        <li>What is the smallest thing you could test this week?</li>
      </ol>
      <button className="btn btn-ghost mt-6" onClick={() => setI((x) => (x + 1 + Math.floor(Math.random() * (STARTUP_CHALLENGES.length - 1))) % STARTUP_CHALLENGES.length)}><Shuffle className="h-4 w-4" aria-hidden /> New challenge</button>
    </div>
  );
}

const MVP = [
  "Wrote the problem in one sentence a stranger understands",
  "Talked to at least 5 people who have the problem",
  "Defined the one action an early user should take",
  "Built the simplest version (form, prototype or concierge)",
  "Put it in front of real users",
  "Measured what they actually did",
  "Decided: keep, change or stop",
];
const KEY = "nexus:mvp-checklist:v1";

export function MvpChecklist() {
  const [done, setDone] = useState<boolean[]>(MVP.map(() => false));
  const [stage, setStage] = useState(0);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved checklist
      if (raw?.done?.length === MVP.length) { setDone(raw.done); setStage(raw.stage ?? 0); }
    } catch {}
  }, []);
  const save = (d: boolean[], s: number) => { setDone(d); setStage(s); try { localStorage.setItem(KEY, JSON.stringify({ done: d, stage: s })); } catch {} };
  const n = done.filter(Boolean).length;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold">MVP checklist</h3>
          <span className="font-mono text-sm text-cyan">{n}/{MVP.length}</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-cyan transition-[width] duration-500" style={{ width: `${(n / MVP.length) * 100}%` }} /></div>
        <ul className="mt-5 space-y-2">
          {MVP.map((m, i) => (
            <li key={m}>
              <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${done[i] ? "border-cyan/50 bg-cyan/5 text-star/70 line-through" : "border-line"}`}>
                <input type="checkbox" className="accent-[#38D9F5]" checked={done[i]} onChange={() => save(done.map((x, j) => (j === i ? !x : x)), stage)} />{m}
              </label>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate">Saved in this browser only.</p>
      </div>
      <div className="card p-6 sm:p-8">
        <h3 className="font-display text-xl font-semibold">Project progress</h3>
        <p className="mt-1 text-sm text-slate">Where is your project today?</p>
        <ol className="relative mt-6 space-y-0">
          {STAGES.map((s, i) => (
            <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
              {i < STAGES.length - 1 && <span className={`absolute left-[15px] top-8 h-full w-0.5 ${i < stage ? "bg-solar" : "bg-line"}`} aria-hidden />}
              <button onClick={() => save(done, i)} aria-pressed={stage === i} className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${i <= stage ? "border-solar bg-solar text-void" : "border-line bg-void text-slate"}`} aria-label={`${i + 1}: set stage to ${s}`}>
                {i < stage ? <Check className="h-4 w-4" aria-hidden /> : <span className="font-mono text-xs">{i + 1}</span>}
              </button>
              <div className="pt-1">
                <div className={`font-display font-semibold ${i === stage ? "text-solar" : ""}`}>{s}</div>
                <div className="text-sm text-slate">{["Problem and audience written down", "Talking to users, testing demand", "Building the first usable version", "Real users are using it", "Repeatable growth, raising or scaling"][i]}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
