"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { GALLERY } from "@/data/gallery";
import { detectRenderMode, type RenderMode } from "@/components/3d/engine/renderMode";
import { useSound } from "@/components/layout/SoundProvider";

const ImpactScene = dynamic(() => import("@/components/3d/scenes/ImpactScene"), { ssr: false });

const ORDER = ["battles", "talks", "workshops"] as const;
const ITEMS = ORDER.flatMap((c) => GALLERY.filter((g) => g.category === c && g.type === "image"));
const CHAPTER_LABEL: Record<string, string> = { battles: "Chapter 01 · Speaking battles", talks: "Chapter 02 · Leader talks", workshops: "Chapter 03 · Workshops & meetups" };

/**
 * Pinned, scroll-driven 3D journey through InteractUp's own photographs.
 * GSAP ScrollTrigger maps scroll position to camera travel. Only shown on devices
 * that run 3D; the accessible HTML timeline and archive below always remain.
 */
export function ImpactCinema() {
  const [mode, setMode] = useState<RenderMode | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [idx, setIdx] = useState(0);
  const [inView, setInView] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability detection needs the browser
    setMode(detectRenderMode());
  }, []);

  useEffect(() => {
    if (!mode || mode === "2d" || !wrap.current) return;
    // GSAP loads only here, when the scroll journey is actually shown (keeps the route chunk light)
    let st: { kill: () => void } | null = null;
    let cancelled = false;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled || !wrap.current) return;
      gsap.registerPlugin(ScrollTrigger);
      st = ScrollTrigger.create({
        trigger: wrap.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        onUpdate: (self) => {
          progress.current = self.progress;
          setIdx(Math.min(ITEMS.length - 1, Math.floor(self.progress * (ITEMS.length + 1))));
          setDone(self.progress > ITEMS.length / (ITEMS.length + 1));
        },
        onToggle: (self) => setInView(self.isActive),
      });
    });
    return () => { cancelled = true; st?.kill(); };
  }, [mode]);

  if (!mode || mode === "2d") return null;
  const cur = ITEMS[idx];
  return <CinemaView wrap={wrap} progress={progress} idx={idx} inView={inView} done={done} mode={mode} cur={cur} />;
}

/** Scrolling through the journey is heard as well as seen: each photograph, each chapter, the milestone. */
function useJourneySound(idx: number, inView: boolean, done: boolean) {
  const { play } = useSound();
  const last = useRef({ idx, done, cat: ITEMS[idx]?.category });
  useEffect(() => {
    const l = last.current;
    if (!inView) { l.idx = idx; l.done = done; l.cat = ITEMS[idx]?.category; return; }
    const frac = idx / Math.max(1, ITEMS.length - 1);
    if (done && !l.done) play("museum-milestone");
    else if (idx !== l.idx) {
      const cat = ITEMS[idx].category;
      if (cat !== l.cat) play("museum-chapter", { note: 2 + ORDER.indexOf(cat as (typeof ORDER)[number]) * 2 });
      play("museum-frame", { note: 3 + Math.round(frac * 7), pan: (idx % 2 ? 0.35 : -0.35) });
      l.cat = cat;
    }
    l.idx = idx; l.done = done;
  }, [idx, inView, done, play]);
}

function CinemaView({ wrap, progress, idx, inView, done, mode, cur }: {
  wrap: React.RefObject<HTMLDivElement | null>; progress: React.RefObject<number>; idx: number; inView: boolean; done: boolean; mode: "high" | "low"; cur: (typeof ITEMS)[number];
}) {
  useJourneySound(idx, inView, done);

  return (
    <section ref={wrap} className="relative" style={{ height: `${(ITEMS.length + 2) * 55}vh` }} aria-label="Cinematic journey through InteractUp's photographs">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#0f1f42,#080B18_70%)]" />
        <ImpactScene quality={mode} paused={!inView} items={ITEMS.map((g) => ({ id: g.id, src: g.src, title: g.title, tag: g.tag }))} progress={progress} milestone="MEMBERS · AS ANNOUNCED BY INTERACTUP, MAY 2026" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-void via-void/80 to-transparent" />
        <div className="shell pointer-events-none absolute inset-x-0 top-24 flex items-start justify-between">
          <div className="max-w-md rounded-2xl">
            <p className="eyebrow">{done ? "Milestone" : CHAPTER_LABEL[cur.category]}</p>
            <p className="mt-2 max-w-md font-display text-2xl font-semibold" aria-live="polite">{done ? "5,000 members, 400+ casing outlines, 300+ students helped with stage anxiety — as announced by InteractUp, May 2026." : cur.title}</p>
          </div>
          <ol className="hidden gap-1.5 lg:flex" aria-hidden>
            {ITEMS.map((g, i) => <li key={g.id} className={`h-1 w-5 rounded-full transition-colors ${i <= idx ? "bg-solar" : "bg-line"}`} />)}
          </ol>
        </div>
        <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-6">
          <p className="pointer-events-none font-mono text-[11px] uppercase tracking-[0.2em] text-slate">Keep scrolling to travel through the archive</p>
          <a href="#archive" className="rounded-full border border-line bg-void/70 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-star/85 backdrop-blur hover:border-star/40 hover:text-star">Skip to the archive ↓</a>
        </div>
      </div>
    </section>
  );
}
