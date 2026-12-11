"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Stage } from "@/components/3d/engine/Stage";

const BuildScene = dynamic(() => import("@/components/3d/scenes/BuildScene"), { ssr: false });

/** What each stage means inside InteractUp's Startup Launchpad. */
const STAGES = [
  { name: "IDEA", text: "Write the problem and your proposed solution as a one-page outline. Bring it to a weekly peer check-in.", action: "Draw a business problem below" },
  { name: "VALIDATION", text: "Test the idea with real people before building. Weekly check-ins give early feedback and help clear roadblocks.", action: "Tick the first MVP checklist items" },
  { name: "MVP", text: "Launch a functional, simple mock-up of your business to the community and learn from how people actually use it.", action: "Track your MVP checklist" },
  { name: "COLLABORATION", text: "Co-founder matchmaking connects you with CA, MBA and tech minds who bring the operating skills you're missing.", action: "List the skills you need in the form" },
  { name: "PITCH", text: "Share outlines and pitch files inside safe weekend showcases before you face investors.", action: "Submit your startup idea" },
];

/** What visibly changes on the prototype at each stage (mirrors the 3D scene). */
const BUILT = ["A glowing seed of an idea", "A crystal shell forms; test rings orbit", "A chrome frame and modules assemble", "Three teammate pods link in", "Polished, raised and in the spotlight"];

export function VenturePath() {
  const [stage, setStage] = useState(0);
  const s = STAGES[stage];
  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-2 lg:gap-10">
      <div className="relative flex flex-col overflow-hidden rounded-[1.75rem] border border-solar/15 bg-[radial-gradient(ellipse_70%_70%_at_50%_40%,#2A1A10_0%,#120F1E_50%,#080B18_100%)]">
        <Stage
          className="h-[360px] sm:h-[470px] lg:min-h-[500px] lg:flex-1"
          label={`Venture prototype. Stage ${stage + 1} of 5: ${s.name} — ${BUILT[stage]}`}
          render={(q, paused) => <BuildScene quality={q} paused={paused} stage={stage} onStage={setStage} />}
          fallback={
            <div className="absolute inset-0 flex items-center justify-between gap-2 px-6" aria-hidden>
              {STAGES.map((x, i) => (
                <div key={x.name} className="flex flex-1 flex-col items-center gap-2">
                  <span className={`grid h-12 w-12 place-items-center rounded-xl border font-mono text-sm ${i <= stage ? "border-solar bg-solar/20 text-solar" : "border-line text-slate"}`}>0{i + 1}</span>
                  <span className="text-[10px] tracking-widest text-slate">{x.name}</span>
                </div>
              ))}
            </div>
          }
        />
        {/* caption sits below the 3D stage in its own band — never over the model, never cut off */}
        <div className="pointer-events-none border-t border-white/[0.06] bg-[#080B18]/70 px-6 py-4 text-center">
          <p className="mx-auto max-w-md text-balance font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-star/80">{BUILT[stage]}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate">Click the prototype to advance</p>
        </div>
      </div>

      <div className="flex flex-col">
        {/* Stage rail: a vertical progress line joins the five stages; every label fully readable */}
        <div role="tablist" aria-label="Venture stages" aria-orientation="vertical" className="relative grid gap-2">
          <span className="pointer-events-none absolute bottom-6 left-[2.15rem] top-6 w-px bg-line" aria-hidden />
          <span className="pointer-events-none absolute left-[2.15rem] top-6 w-px bg-gradient-to-b from-solar to-solar/40 transition-[height] duration-700" style={{ height: `calc(${(stage / 4) * 100}% - ${(stage / 4) * 3}rem)` }} aria-hidden />
          {STAGES.map((x, i) => (
            <button
              key={x.name}
              role="tab"
              aria-selected={stage === i}
              aria-controls="venture-panel"
              onClick={() => setStage(i)}
              className={`group relative flex items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition-[background-color,border-color,box-shadow] duration-300 ${stage === i ? "border-solar/50 bg-[linear-gradient(90deg,rgba(255,145,77,.14),rgba(255,145,77,.03))] shadow-[0_18px_40px_-28px_rgba(255,145,77,.6)]" : i < stage ? "border-white/[0.06] bg-white/[0.02] hover:border-solar/25" : "border-white/[0.06] hover:border-solar/25 hover:bg-white/[0.02]"}`}
            >
              <span className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-xl font-mono text-xs transition-colors ${stage === i ? "bg-solar text-[#1a0d04] shadow-[0_0_20px_-4px_rgba(255,145,77,.8)]" : i < stage ? "bg-solar/20 text-solar" : "bg-[#141c36] text-slate"}`}>{i < stage ? "✓" : `0${i + 1}`}</span>
              <span className="min-w-0 flex-1">
                <span className={`block font-display text-sm font-semibold tracking-[0.14em] ${stage === i ? "text-star" : "text-star/85"}`}>{x.name}</span>
                <span className="block text-xs leading-snug text-slate">{BUILT[i]}</span>
              </span>
              {stage === i && <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-solar">Now</span>}
            </button>
          ))}
        </div>
        <div id="venture-panel" role="tabpanel" className="relative mt-4 flex-1 overflow-hidden rounded-[1.5rem] border border-white/[0.08] bg-[linear-gradient(160deg,rgba(255,145,77,.07),rgba(255,255,255,.015)_45%)] p-6 sm:p-8" aria-live="polite">
          <span className="pointer-events-none absolute right-6 top-5 select-none font-display text-[5.5rem] font-semibold leading-none text-white/[0.04]" aria-hidden>0{stage + 1}</span>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-solar">Stage {stage + 1} of 5</p>
          <h3 className="mt-2 font-display text-[clamp(1.9rem,2.6vw,2.6rem)] font-semibold tracking-[-0.01em]">{s.name}</h3>
          <p className="mt-3 max-w-prose text-star/80">{s.text}</p>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-cyan to-solar transition-[width] duration-700" style={{ width: `${((stage + 1) / 5) * 100}%` }} /></div>
          <p className="mt-4 text-sm text-slate">Next step: <a href={stage === 4 ? "#submit" : "#workspace"} className="text-cyan hover:underline">{s.action}</a></p>
          <div className="mt-6 flex gap-2">
            <button className="btn btn-ghost !py-2 !text-sm" onClick={() => setStage((v) => Math.max(0, v - 1))} disabled={stage === 0}>Back</button>
            <button className="btn btn-primary !py-2 !text-sm" onClick={() => setStage((v) => Math.min(4, v + 1))} disabled={stage === 4}>Next stage</button>
          </div>
        </div>
      </div>
    </div>
  );
}
