"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Stage } from "@/components/3d/engine/Stage";
import { useSound } from "@/components/layout/SoundProvider";

const PortalScene = dynamic(() => import("@/components/3d/scenes/PortalScene"), { ssr: false });

const PORTALS = [
  { id: "students", label: "Students", color: "#38D9F5", blurb: "Initiatives, challenges, communities" },
  { id: "colleges", label: "Colleges", color: "#4F8BFF", blurb: "Immersion and institutional programmes" },
  { id: "companies", label: "Companies", color: "#FF914D", blurb: "Sponsorship and brand partnerships" },
  { id: "communities", label: "Communities & entrepreneurs", color: "#895BFF", blurb: "Networking, startups, events" },
];

export function PartnerPortals() {
  const [hover, setHover] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const { playNode } = useSound();
  const go = (id: string) => {
    setActive(id);
    playNode(PORTALS.findIndex((p) => p.id === id) + 1);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const shown = PORTALS.find((p) => p.id === (hover ?? active));
  return (
    <div>
      <Stage
        className="h-[340px] overflow-hidden rounded-[1.75rem] border border-white/[0.08] bg-[radial-gradient(ellipse_80%_70%_at_50%_45%,#132a5c_0%,#0B1430_45%,#080B18_85%)] shadow-[inset_0_1px_0_rgba(255,255,255,.06),0_40px_80px_-50px_rgba(0,0,0,.9)] sm:h-[460px]"
        label="Four portals: students, colleges, companies, communities and entrepreneurs"
        render={(q, paused) => <PortalScene quality={q} paused={paused} portals={PORTALS} active={active} onSelect={go} onHover={setHover} />}
        fallback={
          <div className="absolute inset-0 grid grid-cols-2 place-items-center gap-4 p-6 sm:grid-cols-4" aria-hidden>
            {PORTALS.map((p) => <span key={p.id} className="grid h-24 w-24 place-items-center rounded-full border-4" style={{ borderColor: p.color, boxShadow: `0 0 40px ${p.color}55` }} />)}
          </div>
        }
      />
      <nav aria-label="Choose your journey" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {PORTALS.map((p) => (
          <a key={p.id} href={`#${p.id}`} data-sound="off" onClick={(e) => { e.preventDefault(); go(p.id); }} onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)}
             className={`rounded-xl border px-4 py-3 transition-colors ${active === p.id ? "border-star bg-star/5" : "border-line hover:border-[#2b3a62]"}`}>
            <span className="flex items-center gap-2 font-display font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} aria-hidden />{p.label}</span>
            <span className="mt-0.5 block text-xs text-slate">{p.blurb}</span>
          </a>
        ))}
      </nav>
      <p className="sr-only" aria-live="polite">{shown ? `${shown.label}: ${shown.blurb}` : ""}</p>
    </div>
  );
}
