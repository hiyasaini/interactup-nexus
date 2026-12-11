"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import type { Opportunity, OppCategory } from "@/data/opportunities";
import { Dialog } from "@/components/ui/primitives";
import dynamic from "next/dynamic";
import { Stage } from "@/components/3d/engine/Stage";

const RadarScene = dynamic(() => import("@/components/3d/scenes/RadarScene"), { ssr: false });

const CATEGORIES: OppCategory[] = ["Public speaking", "Debates", "Competitions", "Workshops", "Wellness sessions", "Networking", "Startup challenges", "Volunteering", "Institutional programmes", "Partner opportunities"];
const AUDIENCES = ["Students", "Professionals", "Founders", "Creatives", "Colleges", "Companies"] as const;

const STATUS_STYLE: Record<Opportunity["status"], string> = {
  "Ongoing (as listed)": "text-cyan border-cyan/40 bg-cyan/10",
  "Listed — dates not published": "text-[#c8b6ff] border-violet/40 bg-violet/10",
  "By enquiry": "text-[#9cc0ff] border-[#4F8BFF]/40 bg-[#4F8BFF]/10",
  "Invite only": "text-[#ffd2a8] border-solar/40 bg-solar/10",
};

export function OpportunityRadar({ items }: { items: Opportunity[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [cats, setCats] = useState<OppCategory[]>([]);
  const [aud, setAud] = useState<string>("All");
  const dq = useDeferredValue(q);
  const stale = dq !== q;
  const openId = params.get("o");
  const open = items.find((o) => o.id === openId) ?? null;

  const filtered = useMemo(() => {
    const t = dq.trim().toLowerCase();
    return items.filter((o) =>
      (!cats.length || cats.includes(o.category)) &&
      (aud === "All" || (o.audiences as string[]).includes(aud)) &&
      (!t || `${o.title} ${o.summary} ${o.category} ${o.details}`.toLowerCase().includes(t)),
    );
  }, [items, dq, cats, aud]);

  const setOpen = (id: string | null) => {
    const sp = new URLSearchParams(params.toString());
    if (id) sp.set("o", id); else sp.delete("o");
    router.replace(`/opportunities${sp.toString() ? `?${sp}` : ""}`, { scroll: false });
  };

  useEffect(() => { if (openId && !open) setOpen(null); /* stale link */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId]);

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <aside className="space-y-6 lg:sticky lg:top-28 lg:h-fit">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" aria-hidden />
          <label htmlFor="opp-q" className="sr-only">Search opportunities</label>
          <input id="opp-q" className="field !pl-9" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <fieldset>
          <legend className="field-label">Category</legend>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => {
              const on = cats.includes(c);
              return <button key={c} className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => setCats((v) => (on ? v.filter((x) => x !== c) : [...v, c]))}>{c}</button>;
            })}
          </div>
        </fieldset>
        <div>
          <label htmlFor="opp-aud" className="field-label">I am…</label>
          <select id="opp-aud" className="field" value={aud} onChange={(e) => setAud(e.target.value)}>
            <option>All</option>{AUDIENCES.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        {(cats.length > 0 || aud !== "All" || q) && <button className="text-sm text-cyan hover:underline" onClick={() => { setCats([]); setAud("All"); setQ(""); }}>Clear filters</button>}
        <div className="rounded-xl border border-line p-4 text-xs text-slate">
          <b className="text-star">How status works.</b> Only items InteractUp lists as recurring show as <i>ongoing</i>. Items without a published date say so — check the official WhatsApp before you plan around them.
        </div>
      </aside>

      <div>
        <Stage
          className="card mb-6 h-[340px] overflow-hidden sm:h-[420px]"
          label={`Radar showing ${filtered.length} opportunities by category and status`}
          render={(q, paused) => <RadarScene quality={q} paused={paused} items={filtered.map((o) => ({ id: o.id, title: o.title, category: o.category, status: o.status }))} selected={openId} onSelect={(id) => setOpen(id)} />}
          fallback={<RadarFallback items={filtered} onSelect={(id) => setOpen(id)} />}
        />
        <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate" aria-hidden>
          {([["#38D9F5", "Ongoing — inner ring"], ["#FF914D", "Invite only"], ["#895BFF", "Dates not published"], ["#4F8BFF", "By enquiry — outer ring"]] as const).map(([c, l]) => (
            <span key={l} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</span>
          ))}
        </div>
        <p className="mb-4 text-sm text-slate" aria-live="polite">{filtered.length} {filtered.length === 1 ? "opportunity" : "opportunities"} · click a radar marker or a card for details</p>
        {stale ? (
          <ul className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="Loading results">
            {[0, 1, 2, 3].map((i) => <li key={i} className="card h-48 animate-pulse bg-midnight/60" />)}
          </ul>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line p-12 text-center">
            <p className="font-display text-xl font-semibold">Nothing matches those filters.</p>
            <p className="mt-2 text-slate">Try fewer categories, or ask in the official community what&apos;s coming up.</p>
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {filtered.map((o) => (
              <li key={o.id}>
                <button onClick={() => setOpen(o.id)} className="card group flex h-full w-full flex-col p-6 text-left transition-colors hover:border-[#2b3a62]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${STATUS_STYLE[o.status]}`}>{o.status}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate">{o.category}</span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold group-hover:text-cyan">{o.title}</h3>
                  <p className="mt-2 flex-1 text-sm text-star/75">{o.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate">
                    <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden />{o.date}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{o.mode}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ""}>
        {open && (
          <div>
            <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${STATUS_STYLE[open.status]}`}>{open.status}</span>
            <p className="mt-4 text-star/85">{open.details}</p>
            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex gap-3"><dt className="flex w-28 items-center gap-1 text-slate"><CalendarDays className="h-4 w-4" aria-hidden />When</dt><dd>{open.date}</dd></div>
              <div className="flex gap-3"><dt className="flex w-28 items-center gap-1 text-slate"><MapPin className="h-4 w-4" aria-hidden />Where</dt><dd>{open.mode}</dd></div>
              <div className="flex gap-3"><dt className="flex w-28 items-center gap-1 text-slate"><Users className="h-4 w-4" aria-hidden />For</dt><dd>{open.audiences.join(", ")}</dd></div>
              <div className="flex gap-3"><dt className="w-28 text-slate">Source</dt><dd className="text-slate">{open.source}</dd></div>
            </dl>
            <a href={open.cta.href} target={open.cta.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="btn btn-primary mt-8">{open.cta.label}</a>
          </div>
        )}
      </Dialog>
    </div>
  );
}

const RING: Record<Opportunity["status"], { r: number; c: string }> = {
  "Ongoing (as listed)": { r: 55, c: "#38D9F5" },
  "Invite only": { r: 85, c: "#FF914D" },
  "Listed — dates not published": { r: 115, c: "#895BFF" },
  "By enquiry": { r: 145, c: "#4F8BFF" },
};

/** 2D radar for devices without 3D: same positions, same click behaviour. */
function RadarFallback({ items, onSelect }: { items: Opportunity[]; onSelect: (id: string) => void }) {
  return (
    <svg viewBox="-180 -180 360 360" className="absolute inset-0 m-auto h-full max-h-[400px] w-full" aria-hidden>
      {[55, 85, 115, 145, 170].map((r) => <circle key={r} r={r} fill="none" stroke="#38D9F5" strokeOpacity={r === 170 ? 0.5 : 0.15} />)}
      <line x1="-170" y1="0" x2="170" y2="0" stroke="#38D9F5" strokeOpacity=".12" /><line x1="0" y1="-170" x2="0" y2="170" stroke="#38D9F5" strokeOpacity=".12" />
      {items.map((o) => {
        const ci = Math.max(0, CATEGORIES.indexOf(o.category));
        const idx = items.filter((x) => x.category === o.category).indexOf(o);
        const a = (ci / CATEGORIES.length) * Math.PI * 2 + ((idx % 3) - 1) * 0.12;
        const ring = RING[o.status];
        return <circle key={o.id} cx={Math.round(Math.cos(a) * ring.r)} cy={Math.round(-Math.sin(a) * ring.r)} r={7} fill={ring.c} className="cursor-pointer" onClick={() => onSelect(o.id)} />;
      })}
    </svg>
  );
}

