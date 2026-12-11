import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { Reveal, SectionHeading } from "@/components/ui/primitives";
import { LazyForm } from "@/components/ui/LazyForm";
import { ChallengeGenerator, MvpChecklist } from "@/features/build-lab/BuildTools";
import { VenturePath } from "@/features/build-lab/VenturePath";
import { OFFICIAL } from "@/data/links";

export const metadata: Metadata = {
  title: "Build Lab — Startup Launchpad",
  description: "Weekly peer check-ins, MVP testing, co-founder matching and venture pitching for early-stage student founders.",
};

const GUIDE = [
  { t: "Weekly check-ins", when: "Weekly peer session", d: "Peer sessions focused on early feedback, clearing launch roadblocks and building minimum viable products. Zero card-swapping — just peer ownership." },
  { t: "MVP testing", when: "Community feedback", d: "Launch a simple, working mock-up of your business to the community and learn from real reactions." },
  { t: "Co-founder matchmaking", when: "One-to-one match", d: "Connect with CA, MBA and tech minds who bring the operating skills you're missing." },
  { t: "Venture pitching", when: "Weekend showcase", d: "Share outlines and pitch files in safe weekend showcases before you face investors." },
];

export default function BuildPage() {
  return (
    <>
      <PageIntro
        accent="solar"
        eyebrow="BUILD · Build Lab"
        title={<>Turn theories into <span className="text-solar">real execution.</span></>}
        lede="InteractUp's Startup Launchpad for early-stage builders: co-create products, track your checklist, find co-founders and pitch."
        aside={
          <div className="card p-6">
            <p className="text-sm text-slate">Join the Start-Up Group</p>
            <p className="mt-1 font-display text-xl font-semibold">Weekly check-ins · free</p>
            <a className="btn btn-primary mt-4" href={OFFICIAL.startupGroupWhatsapp} target="_blank" rel="noopener noreferrer">Message to join</a>
          </div>
        }
      />
      <section className="shell">
        {/* The table: how the Startup Launchpad works, as a structured four-row comparison */}
        <div className="overflow-hidden rounded-[1.5rem] border border-white/[0.08] bg-[linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.01))]">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-6 py-5 sm:px-8">
            <h2 className="font-display text-xl font-semibold">How the Startup Launchpad works</h2>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate">4 formats · via the free Start-Up Group</p>
          </div>
          <table className="w-full text-left">
            <caption className="sr-only">Startup Launchpad formats, where they happen and what happens</caption>
            <thead className="hidden md:table-header-group">
              <tr className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate">
                <th scope="col" className="w-16 px-8 py-3 font-normal">#</th>
                <th scope="col" className="w-[26%] py-3 pr-6 font-normal">Format</th>
                <th scope="col" className="w-[18%] py-3 pr-6 font-normal">Setting</th>
                <th scope="col" className="py-3 pr-8 font-normal">What happens</th>
              </tr>
            </thead>
            <tbody>
              {GUIDE.map((g, i) => (
                <tr key={g.t} className="group grid grid-cols-[3rem_1fr] gap-x-2 border-t border-line px-6 py-5 transition-colors hover:bg-solar/[0.04] md:table-row md:p-0">
                  <td className="row-span-3 font-mono text-sm text-solar md:px-8 md:py-6 md:align-top">0{i + 1}</td>
                  <th scope="row" className="font-display text-lg font-semibold md:py-6 md:pr-6 md:align-top">{g.t}</th>
                  <td className="mt-1 md:mt-0 md:py-6 md:pr-6 md:align-top"><span className="inline-flex rounded-full border border-solar/25 bg-solar/10 px-2.5 py-1 text-xs text-solar">{g.when}</span></td>
                  <td className="mt-2 text-sm leading-relaxed text-star/75 md:mt-0 md:py-6 md:pr-8 md:align-top">{g.d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="shell pt-24">
        <Reveal><SectionHeading eyebrow="Venture path" title="From idea to pitch — five stages." intro="Click a stage in the blueprint, or use the tabs. Each stage is how InteractUp's Startup Launchpad supports you." /></Reveal>
        <div className="mt-10"><VenturePath /></div>
      </section>

      <section id="workspace" className="shell scroll-mt-24 py-24">
        <Reveal><SectionHeading eyebrow="Workspace" title="Sharpen the idea before you pitch it." /></Reveal>
        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_2fr]">
          <ChallengeGenerator />
          <div className="lg:col-span-1"><MvpChecklist /></div>
        </div>
      </section>

      <section id="submit" className="shell grid gap-12 lg:grid-cols-[1fr_1.5fr]">
        <Reveal>
          <SectionHeading eyebrow="Co-founder matching" title="Submit your startup idea." intro="Describe the idea and the skills you're missing. InteractUp's team uses submissions to match founders with compatible builders and invite them to pitch." />
          <p className="mt-6 text-sm text-slate">Prefer the original route? <a className="text-cyan hover:underline" href={OFFICIAL.pitchDeckForm} target="_blank" rel="noopener noreferrer">Use the official pitch-deck form ↗</a></p>
        </Reveal>
        <LazyForm form="startup" />
      </section>
    </>
  );
}
