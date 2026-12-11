"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { NODES } from "@/data/navigation";
import { INITIATIVES } from "@/data/initiatives";
import { PATHWAYS } from "@/data/applications";
import { useSound } from "@/components/layout/SoundProvider";
import dynamic from "next/dynamic";
import { Stage } from "@/components/3d/engine/Stage";

const ExplorerScene = dynamic(() => import("@/components/3d/scenes/ExplorerScene"), { ssr: false });

const ROUTES: Record<string, { href: string; label: string }[]> = {
  origin: [{ href: "/about", label: "Origin — about InteractUp" }, { href: "/leadership", label: "Leadership Network" }],
  voice: [{ href: "/voice", label: "Voice Studio" }, { href: "/challenges", label: "Challenge Engine" }, { href: "/streak", label: "Streak Vault" }],
  people: [{ href: "/people", label: "People Network" }, { href: "/profile-forge", label: "Profile Forge" }, { href: "/partners", label: "Partner Connect" }],
  mind: [{ href: "/mind", label: "Learning Nodes" }],
  build: [{ href: "/build", label: "Build Lab" }, { href: "/opportunities", label: "Opportunity Radar" }, { href: "/immersion", label: "University Immersion" }],
  impact: [{ href: "/impact", label: "Impact Museum" }, { href: "/leadership", label: "Leadership Network" }],
};

/** Visual node navigator. Every node is a real button (keyboard + screen reader friendly). */
export function NexusExplorer() {
  const [sel, setSel] = useState(NODES[1].key);
  const reduce = useReducedMotion();
  const { playNode } = useSound();
  const node = NODES.find((n) => n.key === sel)!;
  const inits = INITIATIVES.filter((i) => i.node === sel);
  const paths = PATHWAYS.filter((p) => p.node === sel);

  const W = 600, H = 600, c = 300, R = 220;
  const pos = NODES.map((n, i) => {
    const a = (i / NODES.length) * Math.PI * 2 - Math.PI / 2;
    return { n, x: Math.round(c + Math.cos(a) * R), y: Math.round(c + Math.sin(a) * R) };
  });

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_1fr]">
      <div>
        <Stage
          className="h-[420px] overflow-hidden rounded-[1.5rem] border border-line bg-[radial-gradient(ellipse_at_center,#10204a,#080B18_70%)] sm:h-[560px]"
          label={`3D network of the six NEXUS clusters. ${node.label} is selected.`}
          render={(q, paused) => <ExplorerScene quality={q} paused={paused} selected={sel} onSelect={(k) => { setSel(k); playNode(NODES.findIndex((n) => n.key === k)); }} />}
          fallback={<div className="relative mx-auto w-full max-w-[600px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden>
          <defs><radialGradient id="ex-core"><stop offset="0" stopColor="#FFD4B0" /><stop offset="1" stopColor="#FF914D" stopOpacity="0" /></radialGradient></defs>
          <circle cx={c} cy={c} r={R} fill="none" stroke="#1c2642" strokeDasharray="2 8" />
          <circle cx={c} cy={c} r={R * 0.55} fill="none" stroke="#1c2642" />
          {pos.map((p, i) => pos.slice(i + 1).map((q) => (
            <line key={p.n.key + q.n.key} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={p.n.key === sel || q.n.key === sel ? node.color : "#38D9F5"} strokeOpacity={p.n.key === sel || q.n.key === sel ? 0.45 : 0.05} />
          )))}
          {pos.map((p) => (
            <line key={"s" + p.n.key} x1={c} y1={c} x2={p.x} y2={p.y} stroke={p.n.key === sel ? p.n.color : "#FF914D"} strokeOpacity={p.n.key === sel ? 0.9 : 0.2} strokeWidth={p.n.key === sel ? 2.5 : 1} strokeDasharray={p.n.key === sel ? "6 6" : undefined}>
              {p.n.key === sel && !reduce && <animate attributeName="stroke-dashoffset" from="0" to="-48" dur="1.5s" repeatCount="indefinite" />}
            </line>
          ))}
          <circle cx={c} cy={c} r={80} fill="url(#ex-core)" opacity=".7" />
          <circle cx={c} cy={c} r={22} fill="#FFB27A" />
        </svg>
        <div className="absolute inset-0" aria-hidden="true">
          {pos.map((p) => {
            const on = p.n.key === sel;
            return (
              <button
                key={p.n.key}
                tabIndex={-1}
                onClick={() => { setSel(p.n.key); playNode(NODES.indexOf(p.n)); }}
                data-sound="off"
                className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 rounded-full p-2"
                style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
                title={p.n.tagline}
              >
                <span className="relative grid h-12 w-12 place-items-center rounded-full transition-transform duration-300 group-hover:scale-110 sm:h-14 sm:w-14" style={{ background: `${p.n.color}${on ? "55" : "22"}`, boxShadow: on ? `0 0 40px ${p.n.color}` : undefined }}>
                  <span className="h-4 w-4 rounded-full" style={{ background: p.n.color }} />
                </span>
                <span className={`font-display text-xs font-semibold tracking-[0.2em] sm:text-sm ${on ? "text-star" : "text-star/60"}`}>{p.n.label}</span>
              </button>
            );
          })}
        </div>
      </div>}
        />
        <div role="radiogroup" aria-label="Choose a NEXUS cluster" className="mt-4 flex flex-wrap justify-center gap-2">
          {NODES.map((n, i) => (
            <button key={n.key} role="radio" aria-checked={sel === n.key} data-sound="off" onClick={() => { setSel(n.key); playNode(i); }} className={`chip !px-3.5 !py-1.5 !text-xs font-semibold tracking-[0.16em] ${sel === n.key ? "on" : ""}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: n.color }} aria-hidden />{n.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-slate">Click a cluster in the scene or use these buttons — the camera flies to it.</p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={sel} initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -10 }} transition={{ duration: 0.35 }} aria-live="polite">
          <p className="font-display text-sm font-semibold tracking-[0.25em]" style={{ color: node.color }}>{node.label}</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-tight">{node.tagline}</h2>
          <div className="mt-8">
            <h3 className="eyebrow !text-slate">Go to</h3>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {ROUTES[sel].map((r) => (
                <li key={r.href}><Link href={r.href} className="group flex items-center justify-between py-4 font-display text-lg hover:text-cyan">{r.label}<ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>
              ))}
            </ul>
          </div>
          {inits.length > 0 && (
            <div className="mt-8">
              <h3 className="eyebrow !text-slate">Initiatives on this node</h3>
              <ul className="mt-3 grid gap-2">
                {inits.map((i) => <li key={i.id}><Link href={`/people#${i.id}`} className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-sm hover:border-[#2b3a62]"><span>{i.name}</span><span className="text-slate">{i.cadence} · {i.cost}</span></Link></li>)}
              </ul>
            </div>
          )}
          {paths.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {paths.map((p) => <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="chip hover:text-star">Apply: {p.name} <ArrowUpRight className="h-3 w-3" aria-hidden /></a>)}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
