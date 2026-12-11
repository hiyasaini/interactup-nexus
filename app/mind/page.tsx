import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { MindExplorer } from "@/features/mind/MindExplorer";
import { Reveal } from "@/components/ui/primitives";
import { OFFICIAL } from "@/data/links";
import { INITIATIVES } from "@/data/initiatives";

export const metadata: Metadata = {
  title: "Learning Nodes — Mind Nutrients",
  description: "Mind Nutrients: invite-only weekly peer circles of 6–7 where every member teaches a topic in 10 minutes.",
};

const PRINCIPLES = [
  { k: "6–7", t: "people per circle", d: "Small enough that everyone teaches, every week." },
  { k: "10", t: "minutes each", d: "Each member studies a topic on their own, then teaches it to the group." },
  { k: "1", t: "hour, six topics", d: "Teaching others is the fastest way to learn — and to structure your thinking under a timer." },
];

export default function MindPage() {
  const mn = INITIATIVES.find((i) => i.id === "mind-nutrients")!;
  return (
    <>
      <PageIntro
        variant="stacked"
        accent="violet"
        eyebrow="MIND · Learning Nodes"
        title={<>Learn it. <span className="text-violet">Teach it.</span><br />Own it.</>}
        lede="Mind Nutrients is InteractUp's invite-only peer-learning network. Every week, small groups pick complex modern topics — operations, casing frameworks, startup models, valuation — study them independently, and teach them to each other."
      >
        <div className="flex flex-wrap items-center gap-3">
          <a className="btn btn-primary" href={OFFICIAL.mindNutrientsForm} target="_blank" rel="noopener noreferrer">Apply for an invite</a>
          <span className="badge-verify">Invite only · applications reviewed</span>
        </div>
      </PageIntro>

      <section className="shell">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
          {PRINCIPLES.map((p, i) => (
            <Reveal key={p.t} delay={i * 0.08} className="h-full">
              <div className="h-full bg-void p-8">
                <div className="font-display text-7xl font-semibold tracking-tight text-violet">{p.k}</div>
                <div className="mt-2 font-display text-xl font-semibold">{p.t}</div>
                <p className="mt-3 text-star/75">{p.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="shell grid gap-12 py-24 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <p className="eyebrow !text-violet">Why it works</p>
          <h2 className="mt-4 font-display text-4xl font-semibold leading-tight">Teaching forces clarity.</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="space-y-5 text-lg text-star/80">
            <p>Reading about valuation is easy. Explaining it to six peers in ten minutes, and answering their questions, is not — and that gap is where real learning happens.</p>
            <ul className="space-y-3 text-base">
              <li className="flex gap-3"><span className="text-violet">◆</span>Refines rapid thought-structuring under strict timers.</li>
              <li className="flex gap-3"><span className="text-violet">◆</span>Accelerates upskilling by teaching others what you learn.</li>
              <li className="flex gap-3"><span className="text-violet">◆</span>Builds lasting, supportive professional networks.</li>
            </ul>
            <p className="text-base text-slate">Cadence: {mn.cadence}. Cost: {mn.cost}. To preserve the quality of sharing, batches are invite-only; the official site suggests taking part in the weekend showcases to strengthen your application.</p>
          </div>
        </Reveal>
      </section>

      <section className="shell">
        <Reveal><p className="eyebrow !text-violet">Try the format</p><h2 className="mt-3 font-display text-4xl font-semibold">Rehearse your 10 minutes.</h2></Reveal>
        <div className="mt-10"><MindExplorer /></div>
      </section>
    </>
  );
}
