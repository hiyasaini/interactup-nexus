import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { Reveal, SectionHeading } from "@/components/ui/primitives";
import { CohortEstimator, Itinerary, MindGames } from "@/features/immersion/ImmersionTools";
import { LazyForm } from "@/components/ui/LazyForm";
import {
  BEHAVIOURAL_DIMENSIONS, COMPETENCIES, DELHI, INCLUDED, MARKET_SKILLS, OUTCOMES, PEDAGOGY, WORKSHOPS, inr, IMMERSION_RATE_PER_STUDENT_DAY,
} from "@/data/immersion";

export const metadata: Metadata = {
  title: "University Immersion Programme — New Delhi",
  description: "A customisable 2–7 day experiential programme in New Delhi for universities: live market challenges, mind games, workshops and behavioural observation. From ₹3,000 per student per day.",
};

const NAV = [["pedagogy", "Pedagogy"], ["workshops", "Workshops"], ["simulations", "Market challenge"], ["delhi", "Delhi"], ["itinerary", "Itinerary"], ["investment", "Investment"], ["proposal", "Proposal"]];

export default function ImmersionPage() {
  return (
    <>
      <PageIntro
        accent="blue"
        eyebrow="Institutional experiential learning · New Delhi"
        title={<>Where academic theory meets <span className="text-[#8fb7ff]">real-world execution.</span></>}
        lede="InteractUp partners with universities and colleges to run customisable, multi-day immersion programmes in New Delhi — live market challenges, strategic mind games and structured behavioural observation."
        aside={
          <dl className="card grid grid-cols-2 gap-px overflow-hidden !bg-line p-0">
            {[["Duration", "2–7 days (flexible)"], ["Cohort size", "20+ students"], ["Location", "New Delhi"], ["Starting from", `${inr(IMMERSION_RATE_PER_STUDENT_DAY)} / student / day`]].map(([k, v]) => (
              <div key={k} className="bg-midnight p-5"><dt className="text-xs text-slate">{k}</dt><dd className="mt-1 font-display text-lg font-semibold">{v}</dd></div>
            ))}
          </dl>
        }
      >
        <div className="flex flex-wrap gap-3">
          <a href="#proposal" className="btn btn-primary">Partner with us</a>
          <a href="#investment" className="btn btn-ghost">Estimate cohort investment</a>
        </div>
      </PageIntro>

      <nav aria-label="On this page" className="sticky top-16 z-30 border-y border-line bg-void/85 backdrop-blur lg:top-[72px]">
        <ul className="shell flex gap-1 overflow-x-auto py-2">
          {NAV.map(([id, l]) => <li key={id}><a href={`#${id}`} className="block whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-slate hover:bg-cosmic/30 hover:text-star">{l}</a></li>)}
        </ul>
      </nav>

      {/* 01 Pedagogy */}
      <section id="pedagogy" className="shell scroll-mt-32 py-24">
        <Reveal><SectionHeading eyebrow="01 — Pedagogical architecture" title="Designed for Deans, IQAC and Placement Cells." /></Reveal>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
          {PEDAGOGY.map((p, i) => (
            <li key={p.step} className="relative bg-void p-7">
              <span className="inline-grid h-12 w-12 place-items-center rounded-2xl border border-cyan/30 bg-cyan/10 font-display text-2xl font-semibold text-cyan shadow-[0_0_24px_-8px_rgba(56,217,245,.6)]">{i + 1}</span>
              <h3 className="mt-5 font-display text-xl font-semibold">{p.step}</h3>
              <p className="mt-2 text-sm text-star/75">{p.text}</p>
              {i < 3 && <span className="absolute right-5 top-10 hidden text-cyan md:block" aria-hidden>→</span>}
            </li>
          ))}
        </ol>
        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <h3 className="font-display text-2xl font-semibold">12 core competencies</h3>
            <p className="mt-2 text-star/70">Calibrated for Management, Engineering, Law and Liberal Arts cohorts.</p>
          </div>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {COMPETENCIES.map((c, i) => <li key={c} className="flex gap-3 rounded-xl border border-line px-4 py-3 text-sm"><span className="font-mono text-xs text-cyan">{String(i + 1).padStart(2, "0")}</span>{c}</li>)}
          </ul>
        </div>
      </section>

      {/* 02 Workshops */}
      <section id="workshops" className="scroll-mt-32 border-t border-line bg-midnight/40">
        <div className="shell py-24">
          <Reveal><SectionHeading eyebrow="02 — Workshops & performance arenas" title="Personality, empowerment and soft skills — under pressure." /></Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {WORKSHOPS.map((w) => <div key={w.name} className="card p-7"><h3 className="font-display text-2xl font-semibold">{w.name}</h3><p className="mt-2 text-star/75">{w.text}</p></div>)}
          </div>
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            <div>
              <h3 className="font-display text-xl font-semibold">Observed on 7 behavioural dimensions</h3>
              <ul className="mt-4 flex flex-wrap gap-2">{BEHAVIOURAL_DIMENSIONS.map((b) => <li key={b} className="chip !text-sm">{b}</li>)}</ul>
            </div>
            <div className="card p-6">
              <h3 className="font-display text-xl font-semibold">InteractUp Credits</h3>
              <p className="mt-2 text-sm text-star/75">An explicitly fictional in-programme currency earned across rounds and used for resource allocation, accountability and the final standings and awards. It has no monetary value.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 03 Market challenge + mind games */}
      <section id="simulations" className="shell scroll-mt-32 py-24">
        <Reveal><SectionHeading eyebrow="03 — Flagship field simulation" title="The Real Delhi Market Challenge." intro="Teams receive a starting seed amount and must multiply its value through real-world tasks in a live market — applying unit economics, customer discovery, technical problem-solving and live negotiation." /></Reveal>
        <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3">{MARKET_SKILLS.map((s) => <li key={s} className="rounded-xl border border-solar/30 bg-solar/5 px-4 py-4 text-sm">{s}</li>)}</ul>
        <h3 className="mt-20 font-display text-3xl font-semibold">Curated mind games & applied arenas</h3>
        <div className="mt-6"><MindGames /></div>
      </section>

      {/* 04 Delhi */}
      <section id="delhi" className="scroll-mt-32 border-t border-line bg-midnight/40">
        <div className="shell py-24">
          <Reveal><SectionHeading eyebrow="04 — City & cultural exposure" title="Delhi as the classroom." intro="Heritage, governance and commercial landmarks across New Delhi, tailored to your cohort's academic focus and number of days." /></Reveal>
          <ul className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {DELHI.map((p) => <li key={p.name} className="bg-void p-6"><span className="font-mono text-[10px] uppercase tracking-widest text-[#8fb7ff]">{p.tag}</span><h3 className="mt-2 font-display text-lg font-semibold">{p.name}</h3><p className="mt-1 text-sm text-star/70">{p.text}</p></li>)}
          </ul>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="card p-7"><h3 className="font-display text-xl font-semibold">Evenings: live music, jam & grand finale</h3><ul className="mt-3 space-y-1.5 text-sm text-star/80"><li>• Invited artist performance and student sing-along</li><li>• Open-stage showcase for student expression</li><li>• Grand finale and awards with InteractUp Credit honours</li></ul></div>
            <div className="card p-7"><h3 className="font-display text-xl font-semibold">Beyond the immersion</h3><ul className="mt-3 space-y-1.5 text-sm text-star/80"><li>• International Youth Summit (December edition)</li><li>• Special Winners&apos; Arena with winners from other InteractUp platforms</li></ul><p className="mt-3 text-xs text-slate">Subject to each event&apos;s eligibility and selection.</p></div>
          </div>
        </div>
      </section>

      {/* 05 Itinerary */}
      <section id="itinerary" className="shell scroll-mt-32 py-24">
        <Reveal><SectionHeading eyebrow="05 — Modular schedule" title="A signature 2-day core, extendable to 7." /></Reveal>
        <div className="mt-10"><Itinerary /></div>
      </section>

      {/* 06 Investment */}
      <section id="investment" className="scroll-mt-32 border-t border-line bg-midnight/40">
        <div className="shell py-24">
          <Reveal><SectionHeading eyebrow="06 — Institutional investment" title="Cohort budget estimator." intro={`All-inclusive programmes starting from ${inr(IMMERSION_RATE_PER_STUDENT_DAY)} per student per day.`} /></Reveal>
          <div className="mt-10"><CohortEstimator /></div>
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            <div><h3 className="font-display text-xl font-semibold">All-inclusive coverage</h3><ul className="mt-4 grid gap-2 sm:grid-cols-2">{INCLUDED.map((x) => <li key={x} className="flex gap-2 text-sm text-star/85"><span className="text-cyan" aria-hidden>✓</span>{x}</li>)}</ul></div>
            <div><h3 className="font-display text-xl font-semibold">Learning outcomes</h3><ul className="mt-4 grid gap-2 sm:grid-cols-2">{OUTCOMES.map((x) => <li key={x} className="flex gap-2 text-sm text-star/85"><span className="text-solar" aria-hidden>◆</span>{x}</li>)}</ul></div>
          </div>
        </div>
      </section>

      {/* Proposal */}
      <section id="proposal" className="shell grid scroll-mt-32 gap-12 py-24 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <SectionHeading eyebrow="Request a university proposal" title="Tell us about your cohort." intro="We'll come back with a tailored itinerary and a customised quotation." />
          <p className="mt-6 font-display text-lg text-slate">Practical learning. Real-world exposure. Personal growth.</p>
        </Reveal>
        <LazyForm form="proposal" />
      </section>
    </>
  );
}
