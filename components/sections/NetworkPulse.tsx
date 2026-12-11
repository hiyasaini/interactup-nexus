"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { NODES } from "@/data/navigation";
import { INITIATIVES } from "@/data/initiatives";

/**
 * NETWORK PULSE — a map of how InteractUp's real initiatives, audiences and places connect.
 * Every node is from the official site. There is no live activity data here, by design.
 */
type Layer = "initiatives" | "audiences" | "places";

const AUDIENCES = [
  { id: "students", label: "Students" },
  { id: "professionals", label: "Professionals" },
  { id: "founders", label: "Founders" },
  { id: "creatives", label: "Creatives" },
] as const;

const PLACES = [
  { id: "online", label: "Online (WhatsApp & virtual circles)", links: INITIATIVES.map((i) => i.id) },
  { id: "delhi", label: "New Delhi — University Immersion", links: [] as string[] },
  { id: "bangalore", label: "Bangalore — city chapter meetup (May 2026)", links: ["connect-circle"] },
];

export function NetworkPulse() {
  const [layer, setLayer] = useState<Layer>("initiatives");
  const [focus, setFocus] = useState<string | null>(null);

  const W = 1000, H = 620, cx = W / 2, cy = H / 2;
  const nodePos = useMemo(() => Object.fromEntries(NODES.map((n, i) => {
    const a = (i / NODES.length) * Math.PI * 2 - Math.PI / 2;
    return [n.key, { x: Math.round(cx + Math.cos(a) * 175), y: Math.round(cy + Math.sin(a) * 150), n }];
  })), [cx, cy]);

  const outer = useMemo(() => {
    if (layer === "initiatives") {
      return INITIATIVES.map((it, i) => {
        const a = (i / INITIATIVES.length) * Math.PI * 2 - Math.PI / 2 + 0.2;
        return { id: it.id, label: it.name, sub: it.cadence, x: Math.round(cx + Math.cos(a) * 395), y: Math.round(cy + Math.sin(a) * 255), links: [it.node], href: `/people#${it.id}` };
      });
    }
    if (layer === "audiences") {
      return AUDIENCES.map((au, i) => {
        const a = (i / AUDIENCES.length) * Math.PI * 2 - Math.PI / 4;
        const nodes = [...new Set(INITIATIVES.filter((it) => (it.audiences as string[]).includes(au.id)).map((it) => it.node))];
        return { id: au.id, label: au.label, sub: `${INITIATIVES.filter((it) => (it.audiences as string[]).includes(au.id)).length} initiatives`, x: Math.round(cx + Math.cos(a) * 395), y: Math.round(cy + Math.sin(a) * 250), links: nodes, href: "/partners" };
      });
    }
    return PLACES.map((p, i) => {
      const a = (i / PLACES.length) * Math.PI * 2 - Math.PI / 2;
      const nodes = p.id === "delhi" ? ["build", "people", "voice"] : [...new Set(INITIATIVES.filter((it) => p.links.includes(it.id)).map((it) => it.node))];
      return { id: p.id, label: p.label, sub: "", x: Math.round(cx + Math.cos(a) * 390), y: Math.round(cy + Math.sin(a) * 250), links: nodes, href: p.id === "delhi" ? "/immersion" : "/opportunities" };
    });
  }, [layer, cx, cy]);

  const isLit = (key: string) => !focus || focus === key || outer.find((o) => o.id === focus)?.links.includes(key as never);

  return (
    <div className="card relative overflow-hidden p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Network layer" className="flex flex-wrap gap-2">
          {(["initiatives", "audiences", "places"] as Layer[]).map((l) => (
            <button key={l} role="tab" aria-selected={layer === l} className={`chip ${layer === l ? "on" : ""}`} onClick={() => { setLayer(l); setFocus(null); }}>
              {l === "initiatives" ? "Initiatives" : l === "audiences" ? "Who it serves" : "Verified places"}
            </button>
          ))}
        </div>
        <span className="badge-verify">Structure only · no live activity data</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-auto w-full" role="group" aria-label={`Network Pulse showing ${layer} connected to the six NEXUS nodes`}>
        <defs>
          <radialGradient id="np-core"><stop offset="0" stopColor="#FFD4B0" /><stop offset="1" stopColor="#FF914D" stopOpacity="0" /></radialGradient>
        </defs>
        {/* spokes core → nodes */}
        {NODES.map((n) => (
          <line key={`c-${n.key}`} x1={cx} y1={cy} x2={nodePos[n.key].x} y2={nodePos[n.key].y} stroke="#FF914D" strokeOpacity={isLit(n.key) ? 0.5 : 0.08} strokeDasharray="3 6">
            <animate attributeName="stroke-dashoffset" from="0" to="-36" dur="3s" repeatCount="indefinite" />
          </line>
        ))}
        {/* outer → nodes */}
        {outer.map((o) => o.links.map((k) => (
          <line key={`${o.id}-${k}`} x1={o.x} y1={o.y} x2={nodePos[k].x} y2={nodePos[k].y} stroke={nodePos[k].n.color} strokeOpacity={!focus ? 0.28 : focus === o.id || focus === k ? 0.85 : 0.04} strokeWidth={focus === o.id || focus === k ? 1.8 : 1} />
        )))}
        <circle cx={cx} cy={cy} r={70} fill="url(#np-core)" opacity=".6" />
        <circle cx={cx} cy={cy} r={16} fill="#FFB27A" />
        <text x={cx} y={cy + 42} textAnchor="middle" fill="#F4F5FF" fontSize="13" letterSpacing="4" fontFamily="var(--font-display)">INTERACTUP</text>
        {NODES.map((n) => {
          const p = nodePos[n.key];
          return (
            <g key={n.key} tabIndex={0} role="button" aria-label={`${n.label}: ${n.tagline}`} className="cursor-pointer outline-none" onMouseEnter={() => setFocus(n.key)} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus(n.key)} onBlur={() => setFocus(null)}>
              <circle cx={p.x} cy={p.y} r={focus === n.key ? 30 : 22} fill={n.color} opacity={isLit(n.key) ? 0.18 : 0.05} />
              <circle cx={p.x} cy={p.y} r={8} fill={n.color} opacity={isLit(n.key) ? 1 : 0.3} />
              <text x={p.x} y={p.y - 18} textAnchor="middle" fill="#F4F5FF" fontSize="12" fontWeight="600" letterSpacing="3" fontFamily="var(--font-display)" opacity={isLit(n.key) ? 1 : 0.35}>{n.label}</text>
            </g>
          );
        })}
        {outer.map((o) => {
          const lit = !focus || focus === o.id || o.links.includes(focus as never);
          return (
            <g key={o.id} tabIndex={0} role="button" className="cursor-pointer outline-none" onMouseEnter={() => setFocus(o.id)} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus(o.id)} onBlur={() => setFocus(null)}>
              <circle cx={o.x} cy={o.y} r={focus === o.id ? 9 : 6} fill="#F4F5FF" opacity={lit ? 0.95 : 0.25} />
              {/* one <text> so the button's name is exactly its visible text ("Connect Circle Bi-weekly") */}
              <text textAnchor="middle" fill="#F4F5FF" fontSize="13">
                <tspan x={o.x} y={o.y + (o.y > cy ? 24 : -14)} opacity={lit ? 0.92 : 0.25}>{o.label.length > 34 ? o.label.slice(0, 33) + "…" : o.label}</tspan>
                {o.sub && <>{" "}<tspan x={o.x} y={o.y + (o.y > cy ? 40 : -30)} fill="#8995AD" fontSize="11" opacity={lit ? 1 : 0.25}>{o.sub}</tspan></>}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Accessible list alternative */}
      <details className="mt-2 text-sm text-slate">
        <summary className="cursor-pointer">Show as a list</summary>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {outer.map((o) => (
            <li key={o.id}><Link className="text-star hover:text-cyan" href={o.href}>{o.label}</Link> → {o.links.map((k) => nodePos[k].n.label).join(", ")}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
