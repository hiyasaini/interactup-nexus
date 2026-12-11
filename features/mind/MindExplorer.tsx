"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { Stage } from "@/components/3d/engine/Stage";
import { useSound } from "@/components/layout/SoundProvider";
import { TeachPlanner, THEMES } from "./TeachPlanner";

const MindScene = dynamic(() => import("@/components/3d/scenes/MindScene"), { ssr: false });

const DOT = ["#438BFF", "#B48CFF", "#895BFF", "#FFC477", "#38D9F5", "#B48CFF"];

/** Knowledge constellation (full-bleed) + theme picker + 10-minute teaching rehearsal, sharing one theme. */
export function MindExplorer() {
  const [theme, setTheme] = useState(0);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const { play } = useSound();
  const pick = (i: number) => { setTheme(i); play("select", { note: 3 + i }); };
  return (
    <div>
      {/* full-bleed immersive band */}
      <div className="relative left-1/2 w-screen -translate-x-1/2 bg-[radial-gradient(ellipse_70%_80%_at_50%_45%,#1B1640_0%,#0D1028_45%,#080B18_80%)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-void to-transparent" />
        <Stage
          className="h-[min(78vh,760px)] min-h-[440px] [mask-image:radial-gradient(ellipse_80%_75%_at_50%_50%,#000_60%,transparent_100%)]"
          label={`Knowledge constellation of Mind Nutrients themes around the teaching circle. ${THEMES[theme].t} is selected.`}
          render={(q, paused) => (
            <>
              <MindScene quality={q} paused={paused} themes={THEMES.map((t) => t.t)} selected={theme} onSelect={pick} labelRefs={labelRefs} />
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                {THEMES.map((t, i) => (
                  <button
                    key={t.t}
                    type="button"
                    tabIndex={-1}
                    ref={(el) => { labelRefs.current[i] = el; }}
                    onClick={() => pick(i)}
                    className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold opacity-0 shadow-[0_8px_24px_-12px_rgba(0,0,0,.9)] backdrop-blur-md transition-[opacity,background-color,border-color,color] duration-300 ${i === theme ? "border-star/50 bg-star text-void" : "border-white/15 bg-[#0b1022]/85 text-star hover:border-star/40"}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: DOT[i] }} />
                    {t.t}
                  </button>
                ))}
              </div>
            </>
          )}
          fallback={
            <div className="absolute inset-0 grid place-items-center p-6" aria-hidden>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {THEMES.map((t, i) => <span key={t.t} className={`rounded-xl border px-4 py-3 text-center text-sm ${i === theme ? "border-violet bg-violet/15" : "border-line text-slate"}`}>{t.t}</span>)}
              </div>
            </div>
          }
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-void to-transparent" />
        {/* caption for the centre platform, under the whole constellation */}
        <p className="relative z-10 -mt-12 pb-4 text-center">
          <span className="inline-block rounded-full border border-[#B48CFF]/25 bg-[#0b1022]/85 px-4 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] sm:text-[10.5px] sm:tracking-[0.2em] text-[#E4D9FF] shadow-[0_8px_24px_-12px_rgba(0,0,0,.9)] backdrop-blur-md">
            <span aria-hidden className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#B48CFF] align-middle" />
            Teaching circle<span className="hidden sm:inline"> (centre)</span> · one teaches, all learn
          </span>
        </p>
      </div>

      {/* theme picker — clearly separated, keyboard accessible */}
      <div className="mt-2">
        <p className="eyebrow text-center">Choose what you&apos;ll teach</p>
        <div role="radiogroup" aria-label="Learning theme" className="mx-auto mt-5 grid max-w-5xl grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {THEMES.map((t, i) => (
            <button
              key={t.t}
              type="button"
              role="radio"
              aria-checked={theme === i}
              onClick={() => pick(i)}
              className={`group flex flex-col items-start gap-2 rounded-2xl border px-4 py-3.5 text-left transition-all ${theme === i ? "border-violet/70 bg-violet/15 shadow-[0_0_0_1px_rgba(137,91,255,.35),0_18px_40px_-18px_rgba(137,91,255,.6)]" : "border-line bg-panel/60 hover:border-violet/40"}`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: DOT[i], boxShadow: `0 0 10px ${DOT[i]}` }} aria-hidden />
              <span className="font-display text-sm font-semibold">{t.t}</span>
              <span className="text-[11px] leading-snug text-slate">{t.eg[0]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-14">
        <TeachPlanner theme={theme} onTheme={setTheme} />
      </div>
    </div>
  );
}
