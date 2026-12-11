import type { Metadata } from "next";
import { PATHWAYS } from "@/data/applications";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageIntro } from "@/components/layout/PageIntro";
import { Reveal, SectionHeading } from "@/components/ui/primitives";
import { INITIATIVES } from "@/data/initiatives";
import { NODES } from "@/data/navigation";
import { OFFICIAL } from "@/data/links";
import { LiveFeed } from "@/components/sections/LiveFeed";

export const metadata: Metadata = {
  title: "Origin — About InteractUp",
  description: "InteractUp is a free student community built on three pillars: a supportive peer network, fearless impromptu expression, and wellness and authentic bonds.",
};
export const revalidate = 300;

const PILLARS = [
  { n: "01", t: "Supportive Peer Network", d: "No card-swapping ego. Students, MBAs, CAs and creatives connect as genuine, supportive peers.", c: "#895BFF" },
  { n: "02", t: "Fearless Impromptu Expression", d: "Work through stage anxiety and public-speaking fear in weekly certified fluency batches.", c: "#38D9F5" },
  { n: "03", t: "Wellness & Authentic Bonds", d: "Curated wellness circles that offer real support — where strangers become close friends.", c: "#FF914D" },
];

export default function AboutPage() {
  const nodeLabel = (k: string) => NODES.find((n) => n.key === k)?.label;
  return (
    <>
      <PageIntro
        variant="stacked"
        accent="blue"
        eyebrow="Origin · About InteractUp"
        title={<>Start.<br /><span className="ink-reveal">Then become</span> great.</>}
        lede={<>InteractUp&apos;s line is simple: <em className="not-italic text-star">you don&apos;t have to be great to start, but you have to start to be great.</em> It is a free community where students and young professionals practise speaking, find real friends, learn by teaching each other and build things together.</>}
      >
        <div className="flex flex-wrap gap-3">
          <a href={OFFICIAL.whatsappCommunity} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Join the official community</a>
          <Link href="/people" className="btn btn-ghost">Find your circle</Link>
        </div>
      </PageIntro>

      {/* Growth promise */}
      <section className="shell py-20">
        <Reveal><SectionHeading eyebrow="Our growth promise" title="Development and happiness." intro="InteractUp is built on three pillars designed to make you more confident, more supportive and happier." /></Reveal>
        <div className="mt-14 grid gap-10 lg:grid-cols-3">
          {PILLARS.map((p, i) => (
            <Reveal key={p.n} delay={i * 0.08}>
              <div className="group border-t-2 pt-6" style={{ borderColor: p.c }}>
                <span className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em]" style={{ color: p.c }}>
                  <span className="grid h-9 w-9 place-items-center rounded-full border text-[13px] font-semibold tracking-normal transition-shadow duration-300 group-hover:shadow-[0_0_22px_-4px_currentColor]" style={{ borderColor: `${p.c}66`, background: `${p.c}1a` }}>{p.n}</span>
                  Pillar {Number(p.n)} of {PILLARS.length}
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold">{p.t}</h3>
                <p className="mt-3 text-star/75">{p.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Identity facts */}
      <section className="border-y border-line bg-midnight/40">
        <div className="shell grid gap-12 py-20 lg:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <p className="eyebrow">Identity</p>
            <h2 className="mt-4 font-display text-4xl font-semibold leading-tight">A free student community, run by its members.</h2>
            <p className="mt-5 text-star/75">Most initiatives are free; where something is paid or invite-only, it is labelled. The community lives in its official WhatsApp group and in small circles that meet online, with offline meetups and a university immersion programme in New Delhi.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
              {[
                ["Cost to join", "100% free"],
                ["Initiatives mapped", String(INITIATIVES.length)],
                ["Ways to apply", String(PATHWAYS.length)],
                ["Immersion city", "New Delhi"],
                ["Main channel", "Official WhatsApp"],
                ["Contact", OFFICIAL.whatsappNumberDisplay],
              ].map(([k, v]) => (
                <div key={k} className="bg-void p-6">
                  <dt className="text-sm text-slate">{k}</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 font-mono text-[11px] text-slate">All facts above come from interactup.in. Membership figures InteractUp has announced are quoted, with attribution, in the Impact Museum.</p>
          </Reveal>
        </div>
      </section>

      {/* Initiative directory */}
      <section className="shell py-20" id="initiatives">
        <Reveal><SectionHeading eyebrow="Initiative directory" title="Every initiative defined on the official site." intro="Nine initiatives are described in detail on interactup.in. Each one links to its official application route." /></Reveal>
        <div className="mt-12 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">InteractUp initiatives with node, cadence, cost and application link</caption>
            <thead className="bg-midnight/80 font-mono text-[11px] uppercase tracking-[0.14em] text-slate">
              <tr><th className="px-5 py-4">Initiative</th><th className="px-5 py-4">Node</th><th className="px-5 py-4">Cadence</th><th className="px-5 py-4">Cost</th><th className="px-5 py-4"><span className="sr-only">Apply</span></th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {INITIATIVES.map((i) => (
                <tr key={i.id} className="align-top hover:bg-cosmic/10">
                  <td className="px-5 py-5"><div className="font-display text-base font-semibold">{i.name}</div><div className="mt-1 max-w-md text-star/70">{i.summary}</div></td>
                  <td className="px-5 py-5 font-mono text-xs tracking-widest">{nodeLabel(i.node)}</td>
                  <td className="px-5 py-5 text-star/80">{i.cadence}</td>
                  <td className="px-5 py-5"><span className={i.paid ? "text-solar" : "text-cyan"}>{i.cost}</span></td>
                  <td className="px-5 py-5 text-right"><a href={i.applyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-cyan hover:underline">Apply <ArrowUpRight className="h-4 w-4" aria-hidden /></a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border-t border-line bg-midnight/30 py-20">
        <div className="shell">
          <Reveal><SectionHeading eyebrow="Official community information" title="Updates from InteractUp." /></Reveal>
          <div className="mt-12"><LiveFeed /></div>
        </div>
      </section>
    </>
  );
}
