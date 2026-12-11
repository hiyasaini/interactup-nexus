"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, RotateCcw } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { COMMITMENT_OPTIONS, PRIORITY_OPTIONS, PROFILE_OPTIONS, recommend, type Commitment, type Priority, type Profile } from "./matching";
import { NODES } from "@/data/navigation";
import { OPPORTUNITIES } from "@/data/opportunities";
import { useSound } from "@/components/layout/SoundProvider";
import dynamic from "next/dynamic";
import { Stage } from "@/components/3d/engine/Stage";

const PeopleScene = dynamic(() => import("@/components/3d/scenes/PeopleScene"), { ssr: false });
import { PEOPLE_LABELS } from "@/components/3d/scenes/peopleLabels";

const STEPS = ["Your profile", "Your priority", "Your time", "Your interests"] as const;

export function PeopleNetwork() {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [priority, setPriority] = useState<Priority | null>(null);
  const [commitment, setCommitment] = useState<Commitment | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const reduce = useReducedMotion();
  const labelRefs = useRef<Record<string, HTMLElement | null>>({});
  const { play } = useSound();

  const restart = () => { setStep(0); setProfile(null); setPriority(null); setCommitment(null); setInterests([]); setDone(false); };
  const matches = done && profile && priority && commitment ? recommend(profile, priority, commitment, interests) : [];
  const related = done ? OPPORTUNITIES.filter((o) => matches.some((m) => o.cta.href === m.initiative.applyUrl)).slice(0, 3) : [];

  const Option = ({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) => (
    <button
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full rounded-2xl border px-5 py-4 text-left text-base transition-all ${selected ? "border-violet bg-violet/15" : "border-line bg-void/40 hover:border-[#3a4a75]"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div className="card p-6 sm:p-8">
        {!done ? (
          <>
            <div className="flex items-center gap-2" aria-hidden="true">
              {STEPS.map((s, i) => (
                <div key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-violet" : "bg-line"}`} />
              ))}
            </div>
            <p className="eyebrow mt-6 !text-violet">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={reduce ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: -24 }} transition={{ duration: 0.35 }}>
                {step === 0 && (
                  <fieldset className="mt-4">
                    <legend className="font-display text-2xl font-semibold">Which best describes you right now?</legend>
                    <div className="mt-5 grid gap-2">{PROFILE_OPTIONS.map((o) => <Option key={o.id} label={o.label} selected={profile === o.id} onClick={() => { setProfile(o.id); setStep(1); }} />)}</div>
                  </fieldset>
                )}
                {step === 1 && (
                  <fieldset className="mt-4">
                    <legend className="font-display text-2xl font-semibold">What&apos;s your highest upskilling priority?</legend>
                    <div className="mt-5 grid gap-2">{PRIORITY_OPTIONS.map((o) => <Option key={o.id} label={o.label} selected={priority === o.id} onClick={() => { setPriority(o.id); setStep(2); }} />)}</div>
                  </fieldset>
                )}
                {step === 2 && (
                  <fieldset className="mt-4">
                    <legend className="font-display text-2xl font-semibold">How much time can you give each week?</legend>
                    <div className="mt-5 grid gap-2">{COMMITMENT_OPTIONS.map((o) => <Option key={o.id} label={o.label} selected={commitment === o.id} onClick={() => { setCommitment(o.id); setStep(3); }} />)}</div>
                  </fieldset>
                )}
                {step === 3 && (
                  <fieldset className="mt-4">
                    <legend className="font-display text-2xl font-semibold">Anything else that pulls you in?</legend>
                    <p className="mt-1 text-sm text-slate">Optional — pick any. This only re-orders your matches.</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {NODES.filter((n) => n.key !== "origin").map((n) => {
                        const on = interests.includes(n.key);
                        return (
                          <button key={n.key} aria-pressed={on} onClick={() => setInterests((v) => (on ? v.filter((x) => x !== n.key) : [...v, n.key]))} className={`chip !px-4 !py-2 !text-sm ${on ? "on" : ""}`}>
                            <span className="h-2 w-2 rounded-full" style={{ background: n.color }} aria-hidden />{n.label}
                          </button>
                        );
                      })}
                    </div>
                    <button className="btn btn-primary mt-8" onClick={() => { setDone(true); play("unlock"); }}>Show my circle</button>
                  </fieldset>
                )}
              </motion.div>
            </AnimatePresence>
            {step > 0 && <button className="mt-6 inline-flex items-center gap-1 text-sm text-slate hover:text-star" onClick={() => setStep((s) => s - 1)}><ArrowLeft className="h-4 w-4" aria-hidden /> Back</button>}
          </>
        ) : (
          <div aria-live="polite">
            <p className="eyebrow !text-violet">Your circle</p>
            <h2 className="mt-3 font-display text-3xl font-semibold">{matches.length} initiatives fit you best.</h2>
            <ol className="mt-6 space-y-4">
              {matches.map((m, i) => (
                <li key={m.initiative.id} className="rounded-2xl border border-line bg-void/40 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-slate">#{i + 1} · {m.initiative.cadence} · <span className={m.initiative.paid ? "text-solar" : "text-cyan"}>{m.initiative.cost}</span></span>
                      <h3 className="mt-1 font-display text-xl font-semibold">{m.initiative.name}</h3>
                    </div>
                    <span className="shrink-0 rounded-full bg-violet/15 px-3 py-1 font-mono text-xs text-violet">fit {m.fit}</span>
                  </div>
                  <p className="mt-2 text-sm text-star/80">{m.initiative.summary}</p>
                  <ul className="mt-3 space-y-1 text-xs text-slate">{m.reasons.map((r) => <li key={r}>• {r}</li>)}</ul>
                  <a href={m.initiative.applyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-4 !py-2 !text-sm">Apply on the official route <ArrowUpRight className="h-4 w-4" aria-hidden /></a>
                </li>
              ))}
            </ol>
            {related.length > 0 && (
              <div className="mt-6">
                <h3 className="font-display text-lg font-semibold">Related opportunities</h3>
                <ul className="mt-2 space-y-1 text-sm">{related.map((o) => <li key={o.id}><a className="text-cyan hover:underline" href={`/opportunities?o=${o.id}`}>{o.title}</a> <span className="text-slate">· {o.status}</span></li>)}</ul>
              </div>
            )}
            <button className="btn btn-ghost mt-8" onClick={restart}><RotateCcw className="h-4 w-4" aria-hidden /> Start again</button>
          </div>
        )}
      </div>

      <div className="lg:sticky lg:top-24 lg:h-fit">
        <Stage
          className="h-[460px] overflow-hidden rounded-[1.75rem] border border-violet/20 bg-[radial-gradient(ellipse_80%_70%_at_50%_45%,#1A1640_0%,#0D1028_55%,#080B18_100%)] sm:h-[620px]"
          label={matches.length ? `Network graph: you are connected to ${matches.map((m) => m.initiative.name).join(", ")}` : "Network graph of interests, goals and initiatives that lights up as you answer"}
          render={(q, paused) => (
            <>
              <PeopleScene quality={q} paused={paused} profile={profile} priority={priority} commitment={commitment} interests={interests} matches={matches.map((m) => m.initiative.id)} labelRefs={labelRefs} />
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
                {PEOPLE_LABELS.map((l) => (
                  <span key={l.key} ref={(el) => { labelRefs.current[l.key] = el; }} className={`absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap font-semibold opacity-0 ${l.key === "you" ? "font-mono text-[9px] tracking-[0.18em] text-[#1a1540]" /* sits inside the glowing "you" orb */ : "rounded-full border border-white/10 bg-void/70 px-2.5 py-1 text-[11px] text-star/95 backdrop-blur-sm"}`}>
                    {l.key !== "you" && <span className="h-1.5 w-1.5 rounded-full" style={{ background: l.color }} />}
                    {l.text}
                  </span>
                ))}
              </div>
              <ul className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-x-3 gap-y-1 rounded-xl bg-void/60 px-3 py-2 text-[10px] text-slate backdrop-blur-sm" aria-hidden>
                {[["#F4F5FF", "You"], ["#38D9F5", "Profile"], ["#895BFF", "Priority"], ["#FF914D", "Time"], ["#FFC477", "Initiative"]].map(([c, t]) => (
                  <li key={t} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: c }} />{t}</li>
                ))}
              </ul>
            </>
          )}
          fallback={<MatchGraph profile={profile} priority={priority} matches={matches.map((m) => ({ id: m.initiative.id, name: m.initiative.name, node: m.initiative.node }))} />}
        />
        <p className="mt-3 text-center text-xs text-slate">Drag to rotate. Every node is an answer option or a real InteractUp initiative — <strong className="font-medium text-star/80">none of them are people</strong>. Member-to-member matching would need consent and an account.</p>
      </div>
    </div>
  );
}

function MatchGraph({ profile, priority, matches }: { profile: Profile | null; priority: Priority | null; matches: { id: string; name: string; node: string }[] }) {
  const W = 560, H = 520, cx = W / 2, cy = H / 2;
  const you = { x: cx, y: cy };
  const pts = matches.map((m, i) => {
    const a = (i / Math.max(1, matches.length)) * Math.PI * 2 - Math.PI / 2;
    return { ...m, x: Math.round(cx + Math.cos(a) * 185), y: Math.round(cy + Math.sin(a) * 175), color: NODES.find((n) => n.key === m.node)?.color ?? "#fff" };
  });
  const ghosts = Array.from({ length: 22 }, (_, i) => {
    const a = (i * 137.5 * Math.PI) / 180;
    const r = 90 + ((i * 41) % 170);
    return { x: Math.round(cx + Math.cos(a) * r), y: Math.round(cy + Math.sin(a) * r * 0.92) };
  });
  return (
    <div className="relative grid h-full place-items-center overflow-hidden p-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-[560px]" role="img" aria-label={matches.length ? `You are connected to ${matches.map((m) => m.name).join(", ")}` : "Your network will form as you answer"}>
        {ghosts.map((g, i) => <circle key={i} cx={g.x} cy={g.y} r={2} fill="#38D9F5" opacity={0.25} />)}
        {ghosts.slice(0, 14).map((g, i) => <line key={`l${i}`} x1={g.x} y1={g.y} x2={ghosts[(i + 5) % ghosts.length].x} y2={ghosts[(i + 5) % ghosts.length].y} stroke="#38D9F5" strokeOpacity=".07" />)}
        {pts.map((p) => (
          <g key={p.id}>
            <line x1={you.x} y1={you.y} x2={p.x} y2={p.y} stroke={p.color} strokeWidth="2" strokeOpacity=".8" strokeDasharray="5 6">
              <animate attributeName="stroke-dashoffset" from="0" to="-44" dur="2s" repeatCount="indefinite" />
            </line>
            <circle cx={p.x} cy={p.y} r={26} fill={p.color} opacity=".15" />
            <circle cx={p.x} cy={p.y} r={10} fill={p.color} />
            <text x={p.x} y={p.y + (p.y > cy ? 44 : -22)} textAnchor="middle" fill="#F4F5FF" fontSize="15" fontWeight="600">{p.name}</text>
          </g>
        ))}
        <circle cx={you.x} cy={you.y} r={48} fill="#895BFF" opacity={profile ? 0.18 : 0.08} />
        <circle cx={you.x} cy={you.y} r={18} fill={profile ? "#F4F5FF" : "#2a3658"} />
        <text x={you.x} y={you.y + 74} textAnchor="middle" fill="#8995AD" fontSize="13" letterSpacing="3">YOU</text>
        {priority && !matches.length && <text x={cx} y={60} textAnchor="middle" fill="#8995AD" fontSize="13">Mapping your connections…</text>}
      </svg>
    </div>
  );
}
