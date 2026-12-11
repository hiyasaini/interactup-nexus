"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Trophy, X as XIcon, RotateCcw, ShieldCheck, Lock } from "lucide-react";
import { INITIAL, LEVELS, levelName, lose, reset, win, type StreakState } from "./logic";
import { useSound } from "@/components/layout/SoundProvider";
import dynamic from "next/dynamic";
import { Stage } from "@/components/3d/engine/Stage";

const MedalScene = dynamic(() => import("@/components/3d/scenes/MedalScene"), { ssr: false });

const KEY = "nexus:streak-demo:v1";
const TIER = { bronze: "#CD7F32", silver: "#CBD5E1", gold: "#EAB308" } as const;

export function StreakVault() {
  const [s, setS] = useState<StreakState>(INITIAL);
  const [loaded, setLoaded] = useState(false);
  const [unlock, setUnlock] = useState<string | null>(null);
  const [unlocks, setUnlocks] = useState(0);
  const reduce = useReducedMotion();
  const { play } = useSound();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved demo progress
      if (raw) setS(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }, [s, loaded]);

  const doWin = () => {
    const next = win(s);
    if (next.level > s.level) { setUnlock(levelName(next.level)); setUnlocks((n) => n + 1); play("unlock"); setTimeout(() => setUnlock(null), 1800); }
    setS(next);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="badge-demo">Simulator · demo only · no certificates issued</span>
          <span className="font-mono text-xs text-slate">progress saved in this browser</span>
        </div>

        <Stage
          className="-mx-6 mt-6 h-56 sm:-mx-8 sm:h-64"
          label={`3D medals. Current level ${levelName(s.level)}.`}
          render={(q, paused) => <MedalScene quality={q} paused={paused} level={s.level} unlocks={unlocks} />}
          fallback={
            <div className="absolute inset-0 flex items-center justify-center gap-8" aria-hidden>
              {(["#CD7F32", "#D8DEE9", "#F2C14E"] as const).map((c, i) => {
                const reached = s.level >= i * 2;
                return <span key={c} className="grid h-20 w-20 place-items-center rounded-full border-4 text-2xl" style={{ borderColor: reached ? c : "#2A3352", background: reached ? `${c}33` : "transparent", color: reached ? c : "#5B6787" }}>★</span>;
              })}
            </div>
          }
        />

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-line bg-void/50 p-5">
            <div className="text-sm text-slate">Current level</div>
            <div className="mt-1 break-words font-display text-[clamp(1.4rem,5vw,1.9rem)] font-semibold leading-tight" aria-live="polite">{levelName(s.level)}</div>
            {s.needsReclaim && <div className="mt-2 inline-flex items-center gap-1 text-xs text-solar"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Win next match to reclaim</div>}
          </div>
          <div className="rounded-2xl border border-line bg-void/50 p-5">
            <div className="text-sm text-slate">Win streak</div>
            <div className="mt-1 font-display text-3xl font-semibold tabular-nums" aria-live="polite">{s.streak}</div>
          </div>
        </div>

        {/* Ladder — top is Gold 1 */}
        <ol className="mt-8 space-y-2" aria-label="Certificate ladder">
          {[...LEVELS].map((l, i) => ({ ...l, i })).reverse().map((l) => {
            const reached = s.level >= l.i;
            const current = s.level === l.i;
            return (
              <li key={l.name} className={`relative flex items-center gap-4 overflow-hidden rounded-xl border px-4 py-3 transition-all ${current ? "border-star bg-star/5" : reached ? "border-line" : "border-line/60 opacity-55"}`}>
                <motion.span layout className="absolute inset-y-0 left-0" initial={false} animate={{ width: reached ? "100%" : "0%" }} transition={{ duration: reduce ? 0 : 0.7, ease: [0.16, 1, 0.3, 1] }} style={{ background: `linear-gradient(90deg, ${TIER[l.tier]}33, transparent)` }} />
                <span className="relative grid h-9 w-9 place-items-center rounded-full" style={{ background: reached ? TIER[l.tier] : "#1c2642", color: "#0b0f1d" }}>
                  {reached ? <Trophy className="h-4 w-4" aria-hidden /> : <Lock className="h-4 w-4 text-slate" aria-hidden />}
                </span>
                <span className="relative font-display text-lg font-semibold">{l.name}</span>
                <span className="relative ml-auto text-xs text-slate">{l.i === LEVELS.length - 1 ? "Max level" : `Win ${l.i + 1} from Newcomer`}</span>
                {current && <span className="relative rounded-full bg-star px-2 py-0.5 font-mono text-[10px] text-void">YOU</span>}
              </li>
            );
          })}
          <li className={`flex items-center gap-4 rounded-xl border px-4 py-3 ${s.level === -1 ? "border-star bg-star/5" : "border-line/60"}`}>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#1c2642] font-mono text-xs">0</span>
            <span className="font-display text-lg font-semibold">Newcomer</span>
            {s.level === -1 && <span className="ml-auto rounded-full bg-star px-2 py-0.5 font-mono text-[10px] text-void">YOU</span>}
          </li>
        </ol>

        <div className="mt-8 flex flex-wrap gap-3">
          <button className="btn btn-cyan" onClick={doWin}><Trophy className="h-4 w-4" aria-hidden /> Win match</button>
          <button className="btn btn-ghost" onClick={() => { setS(lose(s)); play("error"); }}><XIcon className="h-4 w-4" aria-hidden /> Lose match</button>
          <button className="btn btn-ghost" onClick={() => setS(reset())}><RotateCcw className="h-4 w-4" aria-hidden /> Reset</button>
        </div>

        <AnimatePresence>
          {unlock && (
            <motion.div role="status" className="pointer-events-none absolute inset-0 grid place-items-center bg-void/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div initial={reduce ? false : { scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 14 }} className="text-center">
                <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-solar to-[#ffd2a8] shadow-[0_0_80px_rgba(255,145,77,.6)]"><Trophy className="h-10 w-10 text-void" aria-hidden /></div>
                <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-solar">Level unlocked</p>
                <p className="font-display text-4xl font-semibold">{unlock}</p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-6">
        <div className="card p-6">
          <h2 className="font-display text-xl font-semibold">Simulation feed</h2>
          <ol className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1 text-sm" aria-live="polite">
            {s.log.length === 0 && <li className="text-slate">Win or lose a few matches to watch the ladder work.</li>}
            {[...s.log].reverse().map((e, i) => (
              <li key={e.at + "-" + i} className="flex gap-3 rounded-lg bg-void/50 px-3 py-2">
                <span className={`font-mono text-[10px] uppercase ${e.type === "loss" ? "text-solar" : e.type === "reset" ? "text-slate" : "text-cyan"}`}>{e.type}</span>
                <span className="text-star/85">{e.text}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="card p-6 text-sm text-star/80">
          <h2 className="font-display text-xl font-semibold text-star">The rules (as on the official site)</h2>
          <ul className="mt-4 space-y-2">
            <li>• Every win in a showcase match moves you up one level: Bronze 2 → Bronze 1 → Silver 2 → Silver 1 → Gold 2 → Gold 1.</li>
            <li>• <b>Losing never drops your level.</b> It resets your streak and pauses progress.</li>
            <li>• After a loss, your next win <b>reclaims</b> your level; the following win promotes you again.</li>
            <li>• Real certificates carry a verification ID and are issued by InteractUp after real matches — never by this simulator.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
