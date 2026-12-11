"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Download, Play, RotateCcw, Shuffle, Square } from "lucide-react";
import { toPng } from "html-to-image";
import { CHALLENGES, SPEAKING_TOPICS, type Challenge, type ChallengeCategory } from "@/data/prompts";
import { countFillers, tokenize } from "@/features/voice-studio/metrics";
import { useSound } from "@/components/layout/SoundProvider";

const CATS: (ChallengeCategory | "Any")[] = ["Any", "Pitch", "Defend", "Solve", "Explain", "Create", "Impromptu"];
const LABEL: Record<ChallengeCategory, string> = {
  Pitch: "Pitch a startup", Defend: "Defend an opinion", Solve: "Solve a business problem",
  Explain: "Explain it simply", Create: "Creative thinking", Impromptu: "Impromptu topic",
};

type Phase = "ready" | "running" | "review";

const ALL: Challenge[] = [
  ...CHALLENGES,
  ...SPEAKING_TOPICS.map((t, i) => ({ id: `t${i}`, category: "Impromptu" as const, prompt: t.topic, seconds: 30, checklist: ["Clear opening line", "One story or example", "Clear closing line", "Stayed on topic"] })),
];
/** Event-handler-only helper (kept outside the component so render stays pure). */
const pickRandom = <T,>(xs: T[]): T | undefined => xs[Math.floor(Math.random() * xs.length)];
const poolFor = (c: ChallengeCategory | "Any") => (c === "Any" ? ALL : ALL.filter((x) => x.category === c));

export function ChallengeEngine() {
  const [cat, setCat] = useState<ChallengeCategory | "Any">("Any");
  const [ch, setCh] = useState<Challenge>(CHALLENGES[0]);
  const [phase, setPhase] = useState<Phase>("ready");
  const [left, setLeft] = useState(CHALLENGES[0].seconds);
  const [text, setText] = useState("");
  const [checks, setChecks] = useState<boolean[]>([]);
  const [used, setUsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const startRef = useRef(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const { play } = useSound();

  const pool = useMemo(() => poolFor(cat), [cat]);

  const draw = (from: Challenge[] = pool) => {
    const options = from.filter((c) => c.id !== ch.id);
    const next = pickRandom(options) ?? from[0];
    setCh(next); setLeft(next.seconds); setPhase("ready"); setText(""); setChecks([]);
  };
  const chooseCat = (c: ChallengeCategory | "Any") => { setCat(c); draw(poolFor(c)); };

  const stop = useCallback(() => {
    setUsed(Math.min(ch.seconds, Math.round((performance.now() - startRef.current) / 1000)));
    setPhase("review");
    play("record-stop");
  }, [ch.seconds, play]);

  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => {
      const s = ch.seconds - (performance.now() - startRef.current) / 1000;
      if (s <= 0) { setLeft(0); stop(); } else setLeft(s);
    }, 100);
    return () => clearInterval(id);
  }, [phase, ch, stop]);

  const go = () => { setText(""); setChecks(ch.checklist.map(() => false)); setLeft(ch.seconds); startRef.current = performance.now(); setPhase("running"); play("record-start"); setTimeout(() => taRef.current?.focus(), 30); };

  const words = tokenize(text).length;
  const fillers = countFillers(text).reduce((s, f) => s + f.count, 0);
  const score = checks.filter(Boolean).length;
  const pct = (left / ch.seconds) * 100;

  const savePng = async () => {
    if (!cardRef.current) return; setBusy(true);
    try { const url = await toPng(cardRef.current, { pixelRatio: 2 }); const a = document.createElement("a"); a.href = url; a.download = `interactup-challenge-${ch.category.toLowerCase()}.png`; a.click(); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
          {CATS.map((c) => <button key={c} className={`chip ${cat === c ? "on" : ""}`} aria-pressed={cat === c} onClick={() => chooseCat(c)} disabled={phase === "running"}>{c === "Any" ? "Any" : LABEL[c]}</button>)}
        </div>

        <div className="mt-8 flex items-center justify-between">
          <span className="eyebrow !text-solar">{LABEL[ch.category]} · {ch.seconds}s</span>
          <span className="font-display text-3xl font-semibold tabular-nums" role="timer" aria-live="off">{Math.ceil(phase === "running" ? left : phase === "review" ? 0 : ch.seconds)}s</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-solar to-[#ffd2a8] transition-[width] duration-100" style={{ width: `${phase === "ready" ? 100 : phase === "review" ? 0 : pct}%` }} /></div>
        <p className="mt-6 font-display text-[clamp(1.4rem,3vw,2.2rem)] font-semibold leading-tight text-balance" aria-live="polite">{ch.prompt}</p>

        <label htmlFor="resp" className="field-label mt-6">Your response {phase === "running" ? "— type fast, or speak it aloud and jot key points" : ""}</label>
        <textarea ref={taRef} id="resp" rows={7} className="field" value={text} onChange={(e) => setText(e.target.value)} disabled={phase === "ready"} placeholder={phase === "ready" ? "Press Start to begin the countdown" : "Go!"} />
        <div className="mt-2 flex gap-4 font-mono text-xs text-slate"><span>{words} words</span><span>{fillers} fillers</span></div>

        <div className="mt-6 flex flex-wrap gap-3">
          {phase === "running" ? (
            <button className="btn btn-primary" onClick={stop}><Square className="h-4 w-4" aria-hidden /> Submit now</button>
          ) : (
            <button className="btn btn-primary" onClick={go}><Play className="h-4 w-4" aria-hidden /> {phase === "review" ? "Retry this one" : "Start"}</button>
          )}
          <button className="btn btn-ghost" onClick={() => draw()} disabled={phase === "running"}><Shuffle className="h-4 w-4" aria-hidden /> Random challenge</button>
        </div>
        <p className="mt-4 text-xs text-slate">No account needed. Nothing you type is sent anywhere.</p>
      </div>

      <div className="space-y-6">
        <div className="card p-6">
          <h2 className="font-display text-xl font-semibold">Results</h2>
          {phase !== "review" ? (
            <p className="mt-3 text-sm text-star/70">Submit to score yourself against the checklist for this challenge type. Honest self-review is the point.</p>
          ) : (
            <>
              <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-void/50 p-3"><dt className="text-xs text-slate">Time used</dt><dd className="font-display text-2xl font-semibold">{used}s</dd></div>
                <div className="rounded-xl bg-void/50 p-3"><dt className="text-xs text-slate">Words</dt><dd className="font-display text-2xl font-semibold">{words}</dd></div>
                <div className="rounded-xl bg-void/50 p-3"><dt className="text-xs text-slate">Checklist</dt><dd className="font-display text-2xl font-semibold">{score}/{ch.checklist.length}</dd></div>
              </dl>
              <fieldset className="mt-5">
                <legend className="text-sm text-slate">Tick what you actually did</legend>
                <ul className="mt-2 space-y-2">
                  {ch.checklist.map((c, i) => (
                    <li key={c}>
                      <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${checks[i] ? "border-cyan bg-cyan/10" : "border-line"}`}>
                        <input type="checkbox" checked={!!checks[i]} onChange={() => setChecks((v) => v.map((x, j) => (j === i ? !x : x)))} className="accent-[#38D9F5]" />{c}
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
              <p className="mt-4 text-sm text-star/80">{score === ch.checklist.length ? "Complete answer. Try a harder category next." : score >= ch.checklist.length / 2 ? "Solid. Retry and hit the missing points." : "Good start — retry with the checklist in mind."}</p>
            </>
          )}
        </div>

        <div>
          <div ref={cardRef} className="relative overflow-hidden rounded-2xl bg-[#080B18] p-7">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(255,145,77,.35),transparent_50%)]" />
            <div className="relative">
              <div className="font-mono text-xs uppercase tracking-[0.25em] text-[#FF914D]">InteractUp challenge · {ch.category}</div>
              <p className="mt-4 font-display text-xl font-semibold leading-snug text-[#F4F5FF]">{ch.prompt}</p>
              <div className="mt-6 flex items-center gap-4 text-sm text-[#c9cfe0]">
                <span><Check className="mr-1 inline h-4 w-4 text-[#38D9F5]" aria-hidden />{phase === "review" ? `${score}/${ch.checklist.length} checklist` : "Can you do it?"}</span>
                <span>{phase === "review" ? `${used}s of ${ch.seconds}s` : `${ch.seconds} seconds`}</span>
              </div>
              <div className="mt-6 font-display text-sm font-semibold tracking-[0.18em] text-[#F4F5FF]">INTERACT<span className="text-[#38D9F5]">UP</span></div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-ghost !py-2 !text-sm" onClick={savePng} disabled={busy}><Download className="h-4 w-4" aria-hidden /> {busy ? "Rendering…" : "Save challenge card"}</button>
            <a className="btn btn-ghost !py-2 !text-sm" href={`https://wa.me/?text=${encodeURIComponent(`Try this InteractUp challenge (${ch.seconds}s): ${ch.prompt}`)}`} target="_blank" rel="noopener noreferrer">Challenge a friend</a>
            {phase === "review" && <button className="btn btn-ghost !py-2 !text-sm" onClick={go}><RotateCcw className="h-4 w-4" aria-hidden /> Retry</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
