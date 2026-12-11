"use client";

import { useState } from "react";
import {
  IMMERSION_DAY_PRESETS, IMMERSION_MIN_COHORT, IMMERSION_RATE_PER_STUDENT_DAY, ITINERARY, MIND_GAMES,
  estimateCohort, inr, type GameCat,
} from "@/data/immersion";

/* ------------------------------ Estimator ------------------------------ */
export function CohortEstimator({ onChange }: { onChange?: (students: number, days: number) => void }) {
  const [students, setStudents] = useState(IMMERSION_MIN_COHORT);
  const [days, setDays] = useState<number>(2);
  const { perStudent, cohort } = estimateCohort(students, days);
  const set = (s: number, d: number) => { setStudents(s); setDays(d); onChange?.(s, d); };
  return (
    <div className="card grid gap-8 p-6 sm:p-8 lg:grid-cols-2">
      <div className="space-y-8">
        <div>
          <label htmlFor="ce-students" className="flex justify-between text-sm"><span>Cohort size</span><output className="font-mono text-cyan">{students} students</output></label>
          <input id="ce-students" type="range" min={IMMERSION_MIN_COHORT} max={300} step={5} value={students} onChange={(e) => set(+e.target.value, days)} className="mt-3 w-full accent-[#38D9F5]" />
          <div className="mt-2 flex items-center gap-2">
            <label htmlFor="ce-students-n" className="text-xs text-slate">Exact number</label>
            <input id="ce-students-n" type="number" min={IMMERSION_MIN_COHORT} max={5000} value={students} onChange={(e) => set(Math.max(IMMERSION_MIN_COHORT, Math.min(5000, +e.target.value || IMMERSION_MIN_COHORT)), days)} className="field !w-28 !py-1.5" />
          </div>
        </div>
        <fieldset>
          <legend className="flex w-full justify-between text-sm"><span>Immersion duration</span><output className="font-mono text-cyan">{days} days</output></legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {[2, 3, 4, 5, 6, 7].map((d) => (
              <button key={d} type="button" aria-pressed={days === d} onClick={() => set(students, d)} className={`chip !px-4 !py-2 !text-sm ${days === d ? "on" : ""}`}>
                {d} days{IMMERSION_DAY_PRESETS.includes(d as 2 | 4 | 7) ? "" : "*"}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate">2, 4 and 7 days are the official presets. *Other lengths use the same starting rate and are confirmed in the proposal.</p>
        </fieldset>
      </div>
      <div className="flex flex-col justify-between rounded-2xl border border-line bg-void/50 p-6" aria-live="polite">
        <div>
          <div className="text-sm text-slate">Starting rate per student</div>
          <div className="font-display text-4xl font-semibold tabular-nums">{inr(perStudent)}</div>
          <div className="mt-1 font-mono text-xs text-slate">{inr(IMMERSION_RATE_PER_STUDENT_DAY)} × {days} days</div>
        </div>
        <div className="mt-6 border-t border-line pt-6">
          <div className="text-sm text-slate">Estimated cohort total (starting)</div>
          <div className="font-display text-5xl font-semibold tabular-nums text-cyan">{inr(cohort)}</div>
          <div className="mt-1 font-mono text-xs text-slate">{inr(perStudent)} × {students} students</div>
        </div>
        <p className="mt-6 text-xs text-star/70">This is a starting estimate, not a quotation. Final institutional quotes are customised and scale with accommodation tier, custom technical workshops and extended Delhi/NCR industry visits.</p>
      </div>
    </div>
  );
}

/* ------------------------------ Mind games ------------------------------ */
export function MindGames() {
  const [cat, setCat] = useState<GameCat | "all">("all");
  const [open, setOpen] = useState(0);
  const list = MIND_GAMES.filter((g) => cat === "all" || g.cat === cat);
  const label = { all: `All (${MIND_GAMES.length})`, strategy: "Strategy & Logic", technical: "Technical & Market", leadership: "Leadership & Ethics" } as const;
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter mind games">
        {(Object.keys(label) as (keyof typeof label)[]).map((k) => <button key={k} aria-pressed={cat === k} className={`chip ${cat === k ? "on" : ""}`} onClick={() => { setCat(k); setOpen(0); }}>{label[k]}</button>)}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <ol className="divide-y divide-line border-y border-line">
          {list.map((g, i) => (
            <li key={g.title}>
              <button onClick={() => setOpen(i)} aria-pressed={open === i} className={`flex w-full items-center gap-4 py-3.5 text-left ${open === i ? "text-cyan" : "hover:text-star"}`}>
                <span className="w-8 font-mono text-xs text-slate">{String(MIND_GAMES.indexOf(g) + 1).padStart(2, "0")}</span>
                <span className="flex-1 font-display text-lg font-semibold">{g.title}</span>
                <span className="hidden text-xs text-slate sm:block">{g.focus}</span>
              </button>
            </li>
          ))}
        </ol>
        {list[open] && (
          <div className="card h-fit p-7" aria-live="polite">
            <p className="font-mono text-xs uppercase tracking-widest text-cyan">{list[open].focus}</p>
            <h3 className="mt-2 font-display text-3xl font-semibold">{list[open].title}</h3>
            <p className="mt-4 text-star/80">{list[open].desc}</p>
            <p className="mt-6 text-sm text-slate">Best fit: <span className="text-star">{list[open].fit}</span></p>
          </div>
        )}
      </div>
      <p className="mt-4 text-sm text-slate">And more custom formats, calibrated to your department&apos;s academic goals before the cohort arrives.</p>
    </div>
  );
}

/* ------------------------------ Itinerary ------------------------------ */
export function Itinerary() {
  const [d, setD] = useState(0);
  return (
    <div>
      <div role="tablist" aria-label="Itinerary days" className="flex flex-wrap gap-2">
        {ITINERARY.map((x, i) => <button key={x.day} role="tab" id={`it-tab-${i}`} aria-selected={d === i} aria-controls="it-panel" className={`chip !px-4 !py-2 !text-sm ${d === i ? "on" : ""}`} onClick={() => setD(i)}>{x.day}</button>)}
      </div>
      <div id="it-panel" role="tabpanel" aria-labelledby={`it-tab-${d}`} className="card mt-6 p-7">
        <h3 className="font-display text-2xl font-semibold">{ITINERARY[d].day} — {ITINERARY[d].title}</h3>
        <ol className="mt-5 space-y-3">
          {ITINERARY[d].items.map((it, i) => <li key={it} className="flex gap-4"><span className="font-mono text-sm text-cyan">{String(i + 1).padStart(2, "0")}</span><span className="text-star/85">{it}</span></li>)}
        </ol>
      </div>
    </div>
  );
}

