import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/layout/PageIntro";
import { Reveal } from "@/components/ui/primitives";
import { LazyForm } from "@/components/ui/LazyForm";
import { PartnerPortals } from "@/features/partners/PartnerPortals";
import { OFFICIAL } from "@/data/links";

export const metadata: Metadata = {
  title: "Partner Connect — students, colleges, companies, communities",
  description: "How students, colleges, companies and founders can work with InteractUp.",
};

const SECTIONS = [
  {
    id: "students", label: "Students", color: "#38D9F5", title: "Find your people, then find your voice.",
    points: ["Explore opportunities in the Radar", "Find a circle in three questions", "Take timed speaking and pitch challenges", "Join free initiatives and weekend debates"],
    ctas: [{ l: "Find your circle", h: "/people" }, { l: "Opportunity Radar", h: "/opportunities" }, { l: "Join the community", h: OFFICIAL.whatsappCommunity }],
  },
  {
    id: "colleges", label: "Colleges", color: "#4F8BFF", title: "Experiential learning your students will remember.",
    points: ["University Immersion Programme in New Delhi (2–7 days)", "Institutional partnerships and campus collaborations", "Faculty insights from structured behavioural observation", "Cohort budget estimator and proposal request"],
    ctas: [{ l: "University Immersion", h: "/immersion" }, { l: "Estimate a cohort", h: "/immersion#investment" }],
  },
  {
    id: "companies", label: "Companies", color: "#FF914D", title: "Meet ambitious students where they practise.",
    points: ["Sponsor showcases, debates and casing challenges", "Brand collaborations with a student community", "Leader Talks and professional interactions", "Event partnerships and offline meetups"],
    ctas: [{ l: "Send a partnership enquiry", h: "#enquire" }, { l: "See past Leader Talks", h: "/impact" }],
  },
  {
    id: "communities", label: "Communities & entrepreneurs", color: "#895BFF", title: "Build alongside people who show up every week.",
    points: ["Startup collaboration and co-founder matching", "Peer networking through professionals groups", "Community events and volunteering with InteractUp Social", "Blueprint Syndicate partner projects"],
    ctas: [{ l: "Build Lab", h: "/build" }, { l: "All application pathways", h: "/connect" }],
  },
];

export default function PartnersPage() {
  return (
    <>
      <PageIntro
        accent="blue"
        eyebrow="PARTNERS · Partner Connect"
        title={<>Four ways <span className="text-[#8fb7ff]">into the network.</span></>}
        lede="Different people need different things from InteractUp. Jump to yours."
      >
      </PageIntro>
      <section className="shell pb-16 lg:pb-24"><PartnerPortals /></section>

      {SECTIONS.map((s, i) => (
        <section key={s.id} id={s.id} className={`scroll-mt-24 border-t border-line ${i % 2 ? "bg-midnight/40" : ""}`}>
          <div className="shell grid gap-10 py-20 lg:grid-cols-[1fr_1.2fr]">
            <Reveal>
              <p className="font-display text-sm font-semibold tracking-[0.25em]" style={{ color: s.color }}>{s.label.toUpperCase()}</p>
              <h2 className="mt-4 font-display text-4xl font-semibold leading-tight">{s.title}</h2>
              <div className="mt-8 flex flex-wrap gap-3">
                {s.ctas.map((c, j) => {
                  const ext = c.h.startsWith("http");
                  const cls = j === 0 ? "btn btn-primary" : "btn btn-ghost";
                  return ext
                    ? <a key={c.l} className={cls} href={c.h} target="_blank" rel="noopener noreferrer">{c.l}</a>
                    : <Link key={c.l} className={cls} href={c.h}>{c.l} {j === 0 && <ArrowRight className="h-4 w-4" aria-hidden />}</Link>;
                })}
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {s.points.map((p) => <li key={p} className="rounded-2xl border border-line bg-void/40 p-5 text-star/85"><span className="mb-3 block h-1 w-8 rounded-full" style={{ background: s.color }} aria-hidden />{p}</li>)}
              </ul>
            </Reveal>
          </div>
        </section>
      ))}

      <section id="enquire" className="scroll-mt-24 border-t border-line">
        <div className="shell grid gap-12 py-20 lg:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <p className="eyebrow !text-solar">Partnership enquiry</p>
            <h2 className="mt-4 font-display text-4xl font-semibold leading-tight">Tell us what you have in mind.</h2>
            <p className="mt-4 text-star/75">Enquiries go to the InteractUp team. The official site handles partnership queries over WhatsApp — you can use either route.</p>
          </Reveal>
          <LazyForm form="partner" />
        </div>
      </section>
    </>
  );
}
