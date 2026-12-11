import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { PeopleNetwork } from "@/features/people-network/PeopleNetwork";
import { INITIATIVES } from "@/data/initiatives";
import { NODES } from "@/data/navigation";
import { Reveal, SectionHeading } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "People Network — Find your circle",
  description: "Answer three questions and get matched to InteractUp initiatives, with the reasons shown.",
};

export default function PeoplePage() {
  return (
    <>
      <PageIntro
        accent="violet"
        eyebrow="PEOPLE · Find Your Circle"
        title={<>Three questions to <span className="text-violet">your people.</span></>}
        lede="InteractUp's original matcher, rebuilt. Your answers map to real initiatives, ordered by how well they fit the time you have — and you can see why."
      />
      <section className="shell"><PeopleNetwork /></section>

      <section className="shell py-24">
        <Reveal><SectionHeading eyebrow="All circles" title="Every initiative you can be matched to." /></Reveal>
        <div className="mt-10 columns-1 gap-4 md:columns-2 lg:columns-3">
          {INITIATIVES.map((i) => {
            const n = NODES.find((x) => x.key === i.node)!;
            return (
              <article key={i.id} id={i.id} className="card mb-4 break-inside-avoid scroll-mt-28 p-6">
                <div className="flex items-center justify-between font-mono text-[11px] tracking-widest">
                  <span style={{ color: n.color }}>{n.label}</span><span className="text-slate">{i.cadence}</span>
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold">{i.name}</h3>
                <p className="mt-2 text-sm text-star/80">{i.details}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">{i.benefits.map((b) => <li key={b} className="chip">{b}</li>)}</ul>
                <div className="mt-5 flex items-center justify-between">
                  <span className={`text-sm ${i.paid ? "text-solar" : "text-cyan"}`}>{i.cost}</span>
                  <a href={i.applyUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-star hover:text-cyan">Apply ↗</a>
                </div>
              </article>
            );
          })}
        </div>
        <div className="card mt-10 p-6 text-sm text-star/80">
          <h3 className="font-display text-lg font-semibold text-star">Coming with member accounts: people-to-people matching</h3>
          <p className="mt-2">The database already has an opt-in <code className="text-cyan">match_profiles</code> table: members who consent can publish skills, interests and availability, and only other signed-in members who have also opted in can see them. It stays off until InteractUp turns on member accounts and publishes a privacy notice.</p>
        </div>
      </section>
    </>
  );
}
