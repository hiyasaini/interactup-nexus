"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useSound } from "@/components/layout/SoundProvider";

/** The 10-minute teaching format, as a practice timer with a suggested structure. */
const SEGMENTS = [
  { t: "Hook", s: 60, tip: "Why should the group care? One question or surprising fact." },
  { t: "Core idea", s: 240, tip: "Explain the concept in plain words. One diagram beats five slides." },
  { t: "Worked example", s: 180, tip: "Walk through one real case: a company, a number, a decision." },
  { t: "Recap & questions", s: 120, tip: "Three takeaways, then take questions from the circle." },
];
const TOTAL = SEGMENTS.reduce((a, b) => a + b.s, 0);
const ENDS = SEGMENTS.map((_, i) => SEGMENTS.slice(0, i + 1).reduce((a, b) => a + b.s, 0));

export const THEMES = [
  { t: "Operations", eg: ["Queueing at a café", "Inventory turns", "Bottleneck analysis"] },
  { t: "Casing frameworks", eg: ["Profitability tree", "Market sizing", "4Ps vs 3Cs"] },
  { t: "Startup models", eg: ["Marketplaces", "Freemium", "Unit economics"] },
  { t: "Valuation", eg: ["DCF in plain words", "Comparable multiples", "Pre- vs post-money"] },
  { t: "AI", eg: ["What a language model does", "Prompting well", "AI and jobs"] },
  { t: "Personal growth", eg: ["Habit loops", "Deep work", "Giving feedback"] },
];

export function TeachPlanner({ theme: themeProp, onTheme }: { theme?: number; onTheme?: (i: number) => void } = {}) {
  const [left, setLeft] = useState(TOTAL);
  const [running, setRunning] = useState(false);
  const [themeState, setThemeState] = useState(0);
  const theme = themeProp ?? themeState;
  const setTheme = (i: number) => { setThemeState(i); onTheme?.(i); };
  const [topic, setTopic] = useState(THEMES[0].eg[0]);
  const lastTheme = useRef(theme);
  useEffect(() => {
    if (lastTheme.current !== theme) { lastTheme.current = theme; setTopic(THEMES[theme].eg[0]); }
  }, [theme]);
  const last = useRef(0);
  const { play } = useSound();

  useEffect(() => {
    if (!running) return;
    last.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last.current) / 1000; last.current = now;
      setLeft((l) => Math.max(0, l - dt));
    }, 200);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- stop the clock when it reaches zero
    if (left === 0) setRunning(false);
  }, [left]);

  const elapsed = TOTAL - left;
  const activeIdx = ENDS.findIndex((end) => elapsed < end);
  const prevIdx = useRef(activeIdx);
  useEffect(() => { if (running && activeIdx !== prevIdx.current) play("tick"); prevIdx.current = activeIdx; }, [activeIdx, running, play]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(Math.floor(left % 60)).padStart(2, "0");

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="card p-6 sm:p-8">
        <h3 className="font-display text-xl font-semibold">1 · Pick something to teach</h3>
        {onTheme ? <p className="mt-2 text-sm text-slate">Theme: <span className="text-star">{THEMES[theme].t}</span> — pick a topic or write your own.</p> : (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Theme">
          {THEMES.map((t, i) => <button key={t.t} className={`chip ${theme === i ? "on" : ""}`} aria-pressed={theme === i} onClick={() => { setTheme(i); setTopic(t.eg[0]); }}>{t.t}</button>)}
        </div>)}
        <ul className="mt-4 space-y-2">
          {THEMES[theme].eg.map((e) => (
            <li key={e}><button onClick={() => setTopic(e)} aria-pressed={topic === e} className={`w-full rounded-xl border px-4 py-3 text-left text-sm ${topic === e ? "border-violet bg-violet/15" : "border-line"}`}>{e}</button></li>
          ))}
        </ul>
        <label htmlFor="own" className="field-label mt-5">…or your own topic</label>
        <input id="own" className="field" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} />
      </div>

      <div className="card p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold">2 · Teach it in 10 minutes</h3>
          <span className="font-display text-4xl font-semibold tabular-nums" role="timer">{mm}:{ss}</span>
        </div>
        <p className="mt-1 text-sm text-slate">Topic: <span className="text-star">{topic || "—"}</span></p>
        <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-line" aria-hidden>
          {SEGMENTS.map((s, i) => {
            const start = SEGMENTS.slice(0, i).reduce((a, b) => a + b.s, 0);
            const fill = Math.min(1, Math.max(0, (elapsed - start) / s.s));
            return <div key={s.t} className="relative h-full border-r border-void" style={{ width: `${(s.s / TOTAL) * 100}%` }}><div className="h-full bg-gradient-to-r from-violet to-cyan" style={{ width: `${fill * 100}%` }} /></div>;
          })}
        </div>
        <ol className="mt-6 space-y-3">
          {SEGMENTS.map((s, i) => (
            <li key={s.t} className={`rounded-xl border p-4 transition-colors ${i === activeIdx && elapsed > 0 ? "border-cyan bg-cyan/10" : "border-line"}`}>
              <div className="flex justify-between font-medium"><span>{s.t}</span><span className="font-mono text-sm text-slate">{s.s / 60} min</span></div>
              <p className="mt-1 text-sm text-star/70">{s.tip}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex gap-3">
          <button className="btn btn-cyan" onClick={() => setRunning((r) => !r)} disabled={left === 0}>{running ? <><Pause className="h-4 w-4" aria-hidden /> Pause</> : <><Play className="h-4 w-4" aria-hidden /> {elapsed > 0 ? "Resume" : "Start practice"}</>}</button>
          <button className="btn btn-ghost" onClick={() => { setRunning(false); setLeft(TOTAL); }}><RotateCcw className="h-4 w-4" aria-hidden /> Reset</button>
        </div>
        <p className="mt-4 text-xs text-slate">The split above is a NEXUS suggestion for practice, not an official Mind Nutrients rule.</p>
      </div>
    </div>
  );
}
