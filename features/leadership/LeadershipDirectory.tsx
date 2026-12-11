"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { Stage } from "@/components/3d/engine/Stage";
import { detectRenderMode, type RenderMode } from "@/components/3d/engine/renderMode";
import { ChevronLeft, ChevronRight, Eye, LayoutGrid } from "lucide-react";
import type { CommitteeMember } from "@/data/leadership";

const ConstellationScene = dynamic(() => import("@/components/3d/scenes/ConstellationScene"), { ssr: false });

type M = CommitteeMember & { bio?: string | null; photo?: string | null };

/** Official portraits are large PNGs; they load straight from interactup.in (the optimiser could time out on them). */
const optimisable = (src: string) => /^https:\/\/(www\.)?interactup\.in\/assets\//.test(src);

const ROLE_ACCENT: Record<string, string> = { President: "#B48CFF", "General Secretary": "#38D9F5", "Core Member": "#FF914D" };

export function LeadershipDirectory({ members }: { members: M[] }) {
  const tenures = useMemo(() => [...new Set(members.map((m) => m.tenure))], [members]);
  const roles = useMemo(() => [...new Set(members.map((m) => m.role))], [members]);
  const [tenure, setTenure] = useState(tenures[0] ?? "");
  const [role, setRole] = useState<string>("All");
  const [view, setView] = useState<"carousel" | "all">("carousel");
  const [mode, setMode] = useState<RenderMode | "pending">("pending");
  useEffect(() => { setMode(detectRenderMode()); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- capability detection needs the browser
  const inTenure = members.filter((m) => !tenure || m.tenure === tenure);
  // 3D gallery where the device can run it; the 2D committee carousel everywhere else
  if (view === "carousel" && mode !== "2d") return <Gallery members={inTenure} tenure={tenure} tenures={tenures} setTenure={setTenure} onSeeAll={() => setView("all")} />;
  if (view === "carousel") return <Carousel members={inTenure} tenure={tenure} tenures={tenures} setTenure={setTenure} onSeeAll={() => setView("all")} />;
  const shown = members.filter((m) => (!tenure || m.tenure === tenure) && (role === "All" || m.role === role));
  const leads = shown.filter((m) => m.role !== "Core Member");
  const core = shown.filter((m) => m.role === "Core Member");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-y border-line py-4">
        <div className="flex flex-wrap items-center gap-6">
          <div role="group" aria-label="Tenure" className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate">Tenure</span>
            {tenures.map((t) => <button key={t} className={`chip ${tenure === t ? "on" : ""}`} aria-pressed={tenure === t} onClick={() => setTenure(t)}>{t}</button>)}
          </div>
          <div role="group" aria-label="Role" className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate">Role</span>
            {["All", ...roles].map((r) => <button key={r} className={`chip ${role === r ? "on" : ""}`} aria-pressed={role === r} onClick={() => setRole(r)}>{r}</button>)}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate" aria-live="polite">{shown.length} {shown.length === 1 ? "member" : "members"}</p>
          <button type="button" onClick={() => setView("carousel")} className="btn btn-ghost !px-4 !py-2 !text-sm"><LayoutGrid className="h-4 w-4" aria-hidden /> Carousel view</button>
        </div>
      </div>

      {shown.length === 0 && <p className="mt-10 rounded-2xl border border-dashed border-line p-8 text-center text-slate">No members match these filters.</p>}

      <h2 className="sr-only">Committee directory</h2>
      {leads.length > 0 && (
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {leads.map((m, i) => <LeadCard key={m.id} m={m} index={i} />)}
        </div>
      )}

      {core.length > 0 && (
        <>
          {leads.length > 0 && (
            <div className="mb-6 mt-16 flex items-center gap-4">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate">Core members</h2>
              <span className="h-px flex-1 bg-line" aria-hidden />
            </div>
          )}
          <ul className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 ${leads.length ? "" : "mt-10"}`}>
            {core.map((m, i) => <li key={m.id}><MemberCard m={m} index={i} /></li>)}
          </ul>
        </>
      )}
    </div>
  );
}

function Traits({ tagline, accent }: { tagline?: string; accent: string }) {
  if (!tagline) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Tagline">
      {tagline.split("|").map((t) => t.trim()).filter(Boolean).map((t) => (
        <li key={t} className="rounded-full border px-2.5 py-1 text-[11px] leading-none text-star/85" style={{ borderColor: `${accent}40`, background: `${accent}12` }}>{t}</li>
      ))}
    </ul>
  );
}

function Portrait({ m, sizes, className = "", eager = false }: { m: M; sizes: string; className?: string; eager?: boolean }) {
  if (m.photo) {
    return optimisable(m.photo)
      ? <Image src={m.photo} alt={`${m.name}, ${m.role}`} fill unoptimized sizes={sizes} priority={eager} className={`object-cover object-top ${className}`} />
      // eslint-disable-next-line @next/next/no-img-element -- approved photos from Supabase Storage may use any host
      : <img src={m.photo} alt={`${m.name}, ${m.role}`} className={`absolute inset-0 h-full w-full object-cover object-top ${className}`} />;
  }
  // No official portrait: a designed monogram, never a stock face
  return (
    <span className="absolute inset-0 grid place-items-center" aria-hidden>
      <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 200 260" preserveAspectRatio="xMidYMid slice">
        {[[30, 40], [160, 30], [100, 110], [40, 190], [170, 200], [120, 240]].map(([x, y], k, a) => (
          <g key={k}>
            {k > 0 && <line x1={a[k - 1][0]} y1={a[k - 1][1]} x2={x} y2={y} stroke="#B48CFF" strokeOpacity=".35" strokeWidth=".6" />}
            <circle cx={x} cy={y} r="2" fill="#E6E9FF" fillOpacity=".7" />
          </g>
        ))}
      </svg>
      <span className="font-display text-[5.5rem] font-semibold leading-none text-transparent [-webkit-text-stroke:1.5px_rgba(180,140,255,.65)]">{m.name[0]}</span>
    </span>
  );
}

function LeadCard({ m, index }: { m: M; index: number }) {
  const accent = ROLE_ACCENT[m.role] ?? "#B48CFF";
  return (
    <article
      className="lead-card group relative grid overflow-hidden rounded-[1.75rem] border border-white/10 bg-[linear-gradient(140deg,rgba(255,255,255,.05),rgba(255,255,255,.01)_55%)] sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] [animation:rise_.7s_cubic-bezier(.16,1,.3,1)_both]"
      style={{ animationDelay: `${index * 0.08}s`, "--accent": accent } as React.CSSProperties}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-[radial-gradient(ellipse_80%_70%_at_50%_30%,rgba(137,91,255,.35),#0D1428_70%)] sm:aspect-auto sm:min-h-[22rem]">
        <Portrait m={m} sizes="(min-width:1024px) 22vw, (min-width:640px) 45vw, 100vw" className="transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B18] via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-transparent sm:to-[#0b1022]" aria-hidden />
      </div>
      <div className="relative flex flex-col justify-end gap-4 p-7 sm:p-9">
        <span className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-3xl transition-opacity duration-500 group-hover:opacity-40" style={{ background: accent }} aria-hidden />
        <p className="font-mono text-[11px] uppercase tracking-[0.24em]" style={{ color: accent }}>{m.role}</p>
        <h3 className="font-display text-[clamp(2.2rem,3.2vw,3.4rem)] font-semibold leading-none tracking-[-0.02em]">{m.name}</h3>
        <Traits tagline={m.tagline} accent={accent} />
        {m.bio && <p className="text-star/75">{m.bio}</p>}
        <p className="border-t border-line pt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-slate">National Core Committee · Tenure {m.tenure}</p>
      </div>
    </article>
  );
}

function MemberCard({ m, index }: { m: M; index: number }) {
  const accent = ROLE_ACCENT[m.role] ?? "#FF914D";
  return (
    <article
      className="group relative overflow-hidden rounded-[1.4rem] border border-white/[0.08] bg-[#0b1124] transition-[border-color,box-shadow] duration-500 hover:border-white/20 hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,.9),0_0_0_1px_rgba(180,140,255,.08)] [animation:rise_.6s_cubic-bezier(.16,1,.3,1)_both]"
      style={{ animationDelay: `${Math.min(index, 10) * 0.05}s` }}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-[radial-gradient(ellipse_90%_70%_at_50%_25%,rgba(137,91,255,.28),#0D1428_72%)]">
        <Portrait m={m} sizes="(min-width:1536px) 18vw, (min-width:1024px) 22vw, (min-width:640px) 30vw, 48vw" className="transition-transform duration-700 ease-out group-hover:scale-[1.05]" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#0b1124] via-[#0b1124]/70 to-transparent" aria-hidden />
        {/* a soft light sweep on hover */}
        <span className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(105deg,transparent_35%,rgba(255,255,255,.08)_50%,transparent_65%)] transition-transform duration-1000 ease-out group-hover:translate-x-full" aria-hidden />
      </div>
      <div className="relative -mt-16 space-y-2 px-4 pb-5 sm:px-5">
        <h3 className="font-display text-xl font-semibold leading-tight">{m.name}</h3>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: accent }}>{m.role}</p>
        {m.tagline && <p className="text-[13px] leading-snug text-star/70">{m.tagline.split("|").map((t) => t.trim()).join(" · ")}</p>}
      </div>
    </article>
  );
}

/* ------------------------------ The Human Constellation (3D gallery) ------------------------------ */

const GALLERY_ACCENT: Record<string, string> = { President: "#B48CFF", "General Secretary": "#38D9F5", "Core Member": "#FF914D" };

function Gallery({ members, tenure, tenures, setTenure, onSeeAll }: { members: M[]; tenure: string; tenures: string[]; setTenure: (t: string) => void; onSeeAll: () => void }) {
  const n = members.length;
  const [i, setI] = useState(0);
  const go = useCallback((d: number) => setI((c) => (c + d + n) % n), [n]);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [reduce, setReduce] = useState(false);
  useEffect(() => { setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- media query needs the browser
  useEffect(() => { setI(0); }, [tenure]); // eslint-disable-line react-hooks/set-state-in-effect -- restart when the tenure changes
  const people = useMemo(() => members.map((m) => ({ id: m.id, name: m.name, role: m.role, photo: m.photo })), [members]);
  if (!n) return <p className="mt-10 rounded-2xl border border-dashed border-line p-8 text-center text-slate">No members for this tenure.</p>;
  const m = members[i];
  const accent = GALLERY_ACCENT[m.role] ?? "#38D9F5";
  return (
    <div className="relative" data-gallery="3d">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={`The Human Constellation: National Core Committee, tenure ${tenure}`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
          if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
          if (e.key === "Home") { e.preventDefault(); setI(0); }
          if (e.key === "End") { e.preventDefault(); setI(n - 1); }
        }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={(e) => {
          const d = drag.current; drag.current = null;
          if (d && Math.abs(e.clientX - d.x) > 45 && Math.abs(e.clientX - d.x) > Math.abs(e.clientY - d.y)) go(e.clientX < d.x ? 1 : -1);
        }}
        className="relative left-1/2 h-[clamp(560px,80vh,800px)] w-screen -translate-x-1/2 touch-pan-y select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan/50"
      >
        <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_42%,#17163F_0%,#0D1428_48%,#080B18_82%)]" aria-hidden />
        <Stage
          className="h-full w-full [mask-image:linear-gradient(180deg,transparent,#000_8%,#000_88%,transparent)]"
          label={`Committee portraits in a curved 3D gallery. ${m.name}, ${m.role}, is in front.`}
          render={(q, paused) => <ConstellationScene quality={q} paused={paused} people={people} selected={i} onSelect={setI} reduce={reduce} />}
          fallback={null}
        />

        {/* tenure as quiet metadata */}
        <div className="absolute inset-x-0 top-4 z-10 flex flex-wrap justify-center gap-2">
          {tenures.map((t) => (
            <button key={t} type="button" onClick={() => setTenure(t)} aria-pressed={tenure === t}
              className={`rounded-full border px-4 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.2em] backdrop-blur-md transition-colors ${tenure === t ? "border-white/20 bg-[#0b1022]/80 text-star" : "border-white/10 text-slate hover:text-star"}`}>
              Tenure {t} · {n} members
            </button>
          ))}
        </div>

        <button type="button" onClick={() => go(-1)} aria-label="Previous member"
          className="absolute left-3 top-[44%] z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-[#0b1022]/75 text-star backdrop-blur-md transition-colors hover:border-cyan/60 sm:left-8 sm:h-14 sm:w-14">
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" onClick={() => go(1)} aria-label="Next member"
          className="absolute right-3 top-[44%] z-10 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-solar/50 bg-[#0b1022]/75 text-star backdrop-blur-md transition-colors hover:border-solar sm:right-8 sm:h-14 sm:w-14">
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>

        {/* the selected member — HTML, readable at every size */}
        <div key={m.id} className="pointer-events-none absolute inset-x-0 bottom-5 z-10 px-5 text-center sm:bottom-7">
          <p className="rise font-mono text-[11px] uppercase tracking-[0.26em]" style={{ color: accent }}>{m.role}</p>
          <h3 className="rise mt-1.5 font-display text-[clamp(2rem,4.2vw,3.4rem)] font-semibold leading-none tracking-[-0.02em] text-star [text-shadow:0_4px_30px_rgba(8,11,24,.9)]" style={{ animationDelay: ".06s" }}>{m.name}</h3>
          {m.tagline && (
            <ul className="rise mx-auto mt-3 flex max-w-xl flex-wrap justify-center gap-1.5" aria-label="Tagline" style={{ animationDelay: ".12s" }}>
              {m.tagline.split("|").map((t) => t.trim()).filter(Boolean).map((t) => (
                <li key={t} className="rounded-full border border-white/12 bg-[#0b1022]/80 px-3 py-1 text-[12px] leading-none text-star/85 backdrop-blur-md">{t}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* compact, accessible member index */}
      <div className="mx-auto mt-6 flex max-w-5xl flex-col items-center gap-4">
        <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Choose a member">
          {members.map((p, k) => (
            <button key={p.id} type="button" onClick={() => setI(k)} aria-label={p.name} aria-current={k === i}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors ${k === i ? "border-solar/60 bg-solar/10 text-star" : "border-white/10 text-slate hover:border-white/25 hover:text-star"}`}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: GALLERY_ACCENT[p.role] ?? "#38D9F5" }} aria-hidden />
              {p.name}
            </button>
          ))}
        </div>
        <button type="button" onClick={onSeeAll} className="flex h-11 items-center gap-2 rounded-full border border-white/15 bg-[#121a33] px-6 font-display text-sm font-semibold text-star transition-colors hover:border-solar/60">
          <Eye className="h-4 w-4 text-solar" aria-hidden /> See all
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{m.name}, {m.role}. {m.tagline}</p>
    </div>
  );
}

/* ------------------------------ Carousel (like interactup.in/committee) ------------------------------ */

function Carousel({ members, tenure, tenures, setTenure, onSeeAll }: { members: M[]; tenure: string; tenures: string[]; setTenure: (t: string) => void; onSeeAll: () => void }) {
  const n = members.length;
  const [i, setI] = useState(0);
  const go = useCallback((d: number) => setI((c) => (c + d + n) % n), [n]);
  const drag = useRef<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => { setI(0); }, [tenure]); // eslint-disable-line react-hooks/set-state-in-effect -- restart when the tenure changes
  if (!n) return <p className="mt-10 rounded-2xl border border-dashed border-line p-8 text-center text-slate">No members for this tenure.</p>;
  const m = members[i];
  return (
    <div className="relative">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {tenures.map((t) => (
          <button key={t} onClick={() => setTenure(t)} aria-pressed={tenure === t} className={`rounded-full px-6 py-2.5 font-display text-sm font-semibold transition-colors ${tenure === t ? "bg-[linear-gradient(180deg,#F07A3A,#D9551F)] text-white shadow-[0_10px_30px_-10px_rgba(240,122,58,.8)]" : "border border-line text-slate hover:text-star"}`}>Tenure {t}</button>
        ))}
      </div>

      <div
        ref={stage}
        role="region"
        aria-roledescription="carousel"
        aria-label={`National Core Committee, tenure ${tenure}`}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } if (e.key === "ArrowRight") { e.preventDefault(); go(1); } }}
        onPointerDown={(e) => { drag.current = e.clientX; }}
        onPointerUp={(e) => { if (drag.current !== null && Math.abs(e.clientX - drag.current) > 50) go(e.clientX < drag.current ? 1 : -1); drag.current = null; }}
        className="relative mx-auto mt-10 h-[clamp(30rem,44vw,38rem)] max-w-5xl touch-pan-y select-none overflow-hidden rounded-[2rem] outline-none [perspective:1400px] focus-visible:ring-2 focus-visible:ring-solar/60"
      >
        <span className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[38%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F07A3A]/25 blur-[90px]" aria-hidden />
        {members.map((p, k) => {
          let d = k - i;
          if (d > n / 2) d -= n;
          if (d < -n / 2) d += n;
          if (Math.abs(d) > 2) return null;
          const side = d !== 0;
          return (
            <button
              key={p.id}
              type="button"
              tabIndex={side ? -1 : 0}
              aria-hidden={side}
              onClick={() => side && go(d)}
              className="absolute left-1/2 top-1/2 w-[clamp(15rem,26vw,21rem)] transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none"
              style={{
                transform: `translate(-50%, -50%) translateX(${d * 68}%) scale(${side ? 0.82 - (Math.abs(d) - 1) * 0.1 : 1}) rotateY(${-d * 14}deg)`,
                opacity: side ? (Math.abs(d) === 1 ? 0.5 : 0) : 1,
                filter: side ? "blur(3px) saturate(.8)" : "none",
                zIndex: 10 - Math.abs(d),
              }}
            >
              <CommitteeCard m={p} eager={Math.abs(d) <= 1} />
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" onClick={() => go(-1)} className="grid h-14 w-14 place-items-center rounded-full border border-white/15 bg-[#121a33] text-star transition-colors hover:border-solar/60" aria-label="Previous member"><ChevronLeft className="h-5 w-5" aria-hidden /></button>
        <button type="button" onClick={onSeeAll} className="flex h-14 items-center gap-2 rounded-full border border-white/15 bg-[#121a33] px-7 font-display font-semibold text-star transition-colors hover:border-solar/60"><Eye className="h-4 w-4 text-solar" aria-hidden /> See all</button>
        <button type="button" onClick={() => go(1)} className="grid h-14 w-14 place-items-center rounded-full bg-[linear-gradient(180deg,#F07A3A,#D9551F)] text-white shadow-[0_12px_30px_-10px_rgba(240,122,58,.9)] transition-transform hover:scale-105" aria-label="Next member"><ChevronRight className="h-5 w-5" aria-hidden /></button>
      </div>
      <div className="mt-5 flex justify-center gap-2" role="group" aria-label="Choose a member">
        {members.map((p, k) => (
          <button key={p.id} type="button" onClick={() => setI(k)} aria-label={p.name} aria-current={k === i} className={`h-2 rounded-full transition-all duration-300 ${k === i ? "w-8 bg-solar" : "w-2 bg-white/25 hover:bg-white/50"}`} />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{m.name}, {m.role}. {m.tagline}</p>
    </div>
  );
}

/** One committee card in the style of interactup.in/committee: tagline plate, portrait, warm name band. */
function CommitteeCard({ m, eager }: { m: M; eager: boolean }) {
  return (
    <article className="relative aspect-[3/4.4] overflow-hidden rounded-[1.75rem] border-2 border-[#F07A3A]/80 bg-[#120d14] text-left shadow-[0_30px_80px_-30px_rgba(240,122,58,.65)]">
      <div className="absolute inset-0">
        <Portrait m={m} sizes="(min-width:1024px) 26vw, 70vw" eager={eager} />
      </div>
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-[linear-gradient(180deg,transparent,rgba(217,85,31,.85)_55%,#D9551F)]" aria-hidden />
      {m.tagline && (
        <p className="absolute inset-x-4 top-4 rounded-xl border border-[#F07A3A]/45 bg-[#0d0a10]/85 px-3 py-2.5 text-center text-[13px] font-semibold leading-snug text-[#FFB07A] backdrop-blur-sm">
          {m.tagline.split("|").map((t) => t.trim()).join(" | ")}
        </p>
      )}
      <div className="absolute inset-x-6 bottom-6">
        <h3 className="font-display text-[clamp(1.6rem,2.4vw,2.1rem)] font-bold uppercase leading-none tracking-[0.02em] text-white">{m.name}</h3>
        <p className="mt-2 font-display text-sm font-bold uppercase tracking-[0.12em] text-[#FFD2B0]">{m.role}</p>
      </div>
    </article>
  );
}
