"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useScroll, useSpring, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Play, Search } from "lucide-react";
import { GALLERY, GALLERY_CATEGORIES, type GalleryCategory, type GalleryItem } from "@/data/gallery";
import { Dialog } from "@/components/ui/primitives";

const CHAPTERS = [
  { k: "01", t: "Speaking battles", when: "Weekly · ongoing", d: "Impromptu debates, turncoat rounds and the Orator's Arena — where most members first beat stage fear.", cat: "battles" as const },
  { k: "02", t: "Leader talks", when: "Archive", d: "Leaders from consulting, fintech, HR and tech share how they built careers — Bain, Paytm, Volvo India and more.", cat: "talks" as const },
  { k: "03", t: "Workshops & meetups", when: "Archive", d: "CV reviews, mock interviews, marketing masterclasses and the Bangalore professional meetup.", cat: "workshops" as const },
  { k: "04", t: "Reels & mock press", when: "Archive", d: "JAM 2.0 speaking clashes and mock press conferences, captured on video.", cat: "videos" as const },
  { k: "05", t: "5,000 members", when: "May 2026 · as announced", d: "InteractUp announced 5,000 members, 400+ casing outlines solved and 300+ students helped with stage anxiety.", cat: null },
];

export function ImpactMuseum() {
  const [cat, setCat] = useState<GalleryCategory | "all">("all");
  const [q, setQ] = useState("");
  const router = useRouter();
  const params = useSearchParams();
  const openItem = GALLERY.find((g) => g.id === params.get("item")) ?? null;
  const setOpen = (id: string | null) => router.replace(id ? `/impact?item=${id}` : "/impact", { scroll: false });

  const timelineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: timelineRef, offset: ["start 75%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 20 });
  const reduce = useReducedMotion();

  const items = useMemo(() => {
    const t = q.trim().toLowerCase();
    return GALLERY.filter((g) => (cat === "all" || g.category === cat) && (!t || `${g.title} ${g.desc} ${g.tag}`.toLowerCase().includes(t)));
  }, [cat, q]);

  return (
    <>
      <ReelsRail onOpen={setOpen} reduce={!!reduce} />

      {/* Scroll-driven timeline */}
      <section ref={timelineRef} className="relative mx-auto max-w-5xl px-5 py-10 lg:px-8" aria-label="Impact timeline">
        <div className="absolute bottom-0 left-[2.15rem] top-0 w-px bg-line lg:left-1/2" aria-hidden />
        <motion.div className="absolute left-[2.15rem] top-0 w-px origin-top bg-gradient-to-b from-cyan via-violet to-solar lg:left-1/2" style={{ scaleY: reduce ? 1 : progress, height: "100%" }} aria-hidden />
        <ol className="space-y-16">
          {CHAPTERS.map((c, i) => (
            <li key={c.k} className={`relative grid gap-4 pl-16 lg:grid-cols-2 lg:gap-16 lg:pl-0 ${i % 2 ? "" : "lg:[&>div:first-child]:order-2"}`}>
              <span className="absolute left-[1.65rem] top-1 grid h-4 w-4 place-items-center rounded-full border-2 border-void bg-cyan lg:left-1/2 lg:-translate-x-1/2" aria-hidden />
              <motion.div initial={reduce ? false : { opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.7 }} className={i % 2 ? "lg:text-right" : ""}>
                <span className="font-mono text-xs text-slate">{c.when}</span>
                <h3 className="mt-1 font-display text-3xl font-semibold"><span className="mr-3 text-slate">{c.k}</span>{c.t}</h3>
                <p className="mt-3 text-star/75">{c.d}</p>
                {c.cat && <button className="mt-4 text-sm text-cyan hover:underline" onClick={() => { setCat(c.cat); document.getElementById("archive")?.scrollIntoView({ behavior: "smooth" }); }}>See the archive →</button>}
              </motion.div>
              <div className="hidden lg:block">
                {c.cat && (() => {
                  const g = GALLERY.find((x) => x.category === c.cat && x.type === "image");
                  return g ? (
                    <button onClick={() => setOpen(g.id)} className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line" aria-label={`Open ${g.title}`}>
                      <Image src={g.src} alt={g.title} fill sizes="(min-width:1024px) 40vw, 90vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                    </button>
                  ) : null;
                })()}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Archive */}
      <section id="archive" className="shell mt-16 scroll-mt-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Live Experience Gallery</p>
            <h2 className="mt-3 font-display text-4xl font-semibold">The archive</h2>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" aria-hidden />
            <label htmlFor="imp-q" className="sr-only">Search the archive</label>
            <input id="imp-q" className="field !pl-9" placeholder="Search talks, debates…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter archive">
          {GALLERY_CATEGORIES.map((c) => <button key={c.id} className={`chip ${cat === c.id ? "on" : ""}`} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label} <span className="opacity-60">{c.id === "all" ? GALLERY.length : GALLERY.filter((g) => g.category === c.id).length}</span></button>)}
        </div>
        {items.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed border-line p-10 text-center text-slate">No archive items match “{q}”.</p>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {items.map((g, i) => (
              <li key={g.id} className={i % 7 === 0 ? "col-span-2 row-span-2" : ""}>
                <button onClick={() => setOpen(g.id)} className="group relative block h-full min-h-[180px] w-full overflow-hidden rounded-2xl border border-line bg-midnight text-left">
                  {g.type === "image" ? (
                    <>
                      <Image src={g.src} alt="" fill sizes="(min-width:1024px) 12vw, 25vw" className="scale-110 object-cover opacity-35 blur-xl" aria-hidden />
                      <Image src={g.src} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-contain p-2 transition duration-700 group-hover:scale-[1.03]" />
                    </>
                  ) : (
                    <VideoFrame src={g.src} preview={!reduce} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-void via-void/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-cyan">{g.tag}</span>
                    <span className="mt-1 block font-display text-sm font-semibold leading-snug sm:text-base">{g.title}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 text-xs text-slate">Photos and clips are InteractUp&apos;s own, loaded from interactup.in. Thumbnails are real frames from each clip; the full video streams only when you open it.</p>
      </section>

      <Dialog open={!!openItem} onClose={() => setOpen(null)} title={openItem?.title ?? ""} wide>
        {openItem && <Detail item={openItem} onPick={setOpen} />}
      </Dialog>
    </>
  );
}

function Detail({ item, onPick }: { item: GalleryItem; onPick: (id: string) => void }) {
  const related = GALLERY.filter((g) => g.category === item.category && g.id !== item.id).slice(0, 3);
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-void">
        {item.type === "video" ? (
          <video src={item.src} controls preload="metadata" className="max-h-[60vh] w-full" aria-label={item.title} />
        ) : (
          <div className="relative aspect-[4/3] w-full"><Image src={item.src} alt={item.title} fill sizes="(min-width:1024px) 860px, 95vw" className="object-contain" /></div>
        )}
      </div>
      <p className="mt-4 font-mono text-xs uppercase tracking-widest text-cyan">{item.tag}</p>
      <p className="mt-2 text-star/85">{item.desc}</p>
      {related.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm text-slate">Related stories</h3>
          <ul className="mt-2 flex flex-wrap gap-2">{related.map((r) => <li key={r.id}><button className="chip hover:text-star" onClick={() => onPick(r.id)}>{r.title}</button></li>)}</ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Reels ------------------------------ */

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/**
 * A real frame from the clip as its thumbnail (only metadata and one frame are fetched), with a
 * silent preview while the pointer or keyboard focus rests on it. Duration comes from the file itself.
 */
function VideoFrame({ src, preview, onDuration }: { src: string; preview: boolean; onDuration?: (d: number) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const v = ref.current; const host = v?.closest("button, a");
    if (!v || !host || !preview) return;
    const start = () => { v.currentTime = 0; void v.play().catch(() => {}); };
    const stop = () => { v.pause(); try { v.currentTime = 1.5; } catch {} };
    host.addEventListener("pointerenter", start); host.addEventListener("pointerleave", stop);
    host.addEventListener("focus", start); host.addEventListener("blur", stop);
    return () => { host.removeEventListener("pointerenter", start); host.removeEventListener("pointerleave", stop); host.removeEventListener("focus", start); host.removeEventListener("blur", stop); };
  }, [preview]);
  return (
    <>
      <span className={`absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#153B70,#0D1428)] transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`} aria-hidden />
      <video
        ref={ref}
        src={`${src}#t=1.5`}
        preload="metadata"
        muted
        playsInline
        loop
        aria-hidden
        tabIndex={-1}
        onLoadedData={() => setReady(true)}
        onLoadedMetadata={(e) => onDuration?.(e.currentTarget.duration)}
        className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 group-hover:scale-[1.03] ${ready ? "opacity-100" : "opacity-0"}`}
      />
      <span className="absolute inset-0 grid place-items-center" aria-hidden>
        <span className="grid h-14 w-14 place-items-center rounded-full border border-white/30 bg-void/55 backdrop-blur transition-[transform,opacity] duration-300 group-hover:scale-110 group-hover:opacity-0">
          <Play className="h-6 w-6 translate-x-0.5 text-star" />
        </span>
      </span>
    </>
  );
}

function ReelCard({ g, onOpen, reduce }: { g: GalleryItem; onOpen: (id: string) => void; reduce: boolean }) {
  const [dur, setDur] = useState<number | null>(null);
  return (
    <button onClick={() => onOpen(g.id)} className="group block w-full text-left">
      <span className="relative block aspect-[3/4] overflow-hidden rounded-[1.4rem] border border-white/10 bg-midnight shadow-[0_30px_60px_-35px_rgba(0,0,0,.9)] transition-[border-color,box-shadow] duration-500 group-hover:border-solar/40 group-hover:shadow-[0_30px_70px_-30px_rgba(255,145,77,.35)] group-focus-visible:border-solar">
        <VideoFrame src={g.src} preview={!reduce} onDuration={setDur} />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-void/90 to-transparent" aria-hidden />
        {dur !== null && Number.isFinite(dur) && <span className="absolute right-3 top-3 rounded-full bg-void/70 px-2.5 py-1 font-mono text-[11px] text-star/90 backdrop-blur">{fmtTime(dur)}</span>}
        <span className="absolute inset-x-0 bottom-0 p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-solar">{g.tag}</span>
          <span className="mt-1 block font-display text-lg font-semibold leading-snug">{g.title}</span>
        </span>
      </span>
      <span className="mt-3 line-clamp-2 block text-sm text-star/70">{g.desc}</span>
    </button>
  );
}

function ReelsRail({ onOpen, reduce }: { onOpen: (id: string) => void; reduce: boolean }) {
  const reels = GALLERY.filter((g) => g.type === "video");
  const rail = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = () => {
    const r = rail.current; if (!r) return;
    setEdge({ start: r.scrollLeft < 8, end: r.scrollLeft + r.clientWidth > r.scrollWidth - 8 });
  };
  useEffect(() => { update(); window.addEventListener("resize", update); return () => window.removeEventListener("resize", update); }, []);
  const by = (dir: 1 | -1) => { const r = rail.current; if (!r) return; r.scrollBy({ left: dir * r.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" }); };
  if (!reels.length) return null;
  return (
    <section className="relative py-16 lg:py-20" aria-labelledby="reels-h">
      <div className="shell flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow !text-solar">Reels &amp; mock press · {reels.length} clips</p>
          <h2 id="reels-h" className="mt-3 font-display text-[clamp(2rem,3.4vw,3.2rem)] font-semibold leading-tight">Watch the community speak.</h2>
          <p className="mt-2 max-w-xl text-star/70">JAM 2.0 speaking clashes and mock press conferences — hover to preview, open to watch with sound.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => by(-1)} disabled={edge.start} className="grid h-11 w-11 place-items-center rounded-full border border-line text-star transition-colors hover:border-star/50 disabled:opacity-30" aria-label="Previous clips"><ChevronLeft className="h-5 w-5" aria-hidden /></button>
          <button type="button" onClick={() => by(1)} disabled={edge.end} className="grid h-11 w-11 place-items-center rounded-full border border-line text-star transition-colors hover:border-star/50 disabled:opacity-30" aria-label="More clips"><ChevronRight className="h-5 w-5" aria-hidden /></button>
        </div>
      </div>
      <ul
        ref={rail}
        onScroll={update}
        className="mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-[clamp(1.25rem,4.2vw,5rem)] px-[clamp(1.25rem,4.2vw,5rem)] pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Video reels"
      >
        {reels.map((g) => (
          <li key={g.id} className="w-[clamp(15rem,24vw,21rem)] shrink-0 snap-start"><ReelCard g={g} onOpen={onOpen} reduce={reduce} /></li>
        ))}
      </ul>
    </section>
  );
}
