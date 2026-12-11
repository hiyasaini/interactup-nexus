import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mic, Sparkles } from "lucide-react";
import { NexusHero } from "@/components/3d/NexusHero";
import { NetworkPulse } from "@/components/sections/NetworkPulse";
import { LiveFeed } from "@/components/sections/LiveFeed";
import { Reveal, SectionHeading, Tilt } from "@/components/ui/primitives";
import { NODES } from "@/data/navigation";
import { OFFICIAL } from "@/data/links";

export const revalidate = 300;

import { INITIATIVES } from "@/data/initiatives";
import { PATHWAYS } from "@/data/applications";
import { OPPORTUNITIES } from "@/data/opportunities";

// Counts of what NEXUS actually maps from the official site — no unverified statistics.
const STATS = [
  { v: String(INITIATIVES.length), l: "official initiatives" },
  { v: String(PATHWAYS.length), l: "ways to apply" },
  { v: "6", l: "network clusters" },
  { v: String(OPPORTUNITIES.length), l: "listed opportunities" },
];

const AUDIENCES = [
  { t: "Students", d: "Speak without fear, find real friends, learn by teaching, build something.", href: "/partners#students", c: "#38D9F5" },
  { t: "Colleges", d: "A 2–7 day experiential immersion in New Delhi for your cohort.", href: "/immersion", c: "#4F8BFF" },
  { t: "Companies", d: "Speaker sessions, sponsorships and partnerships with a student community.", href: "/partners#companies", c: "#FF914D" },
  { t: "Communities & founders", d: "Co-founders, peer check-ins, volunteering and community events.", href: "/partners#communities", c: "#895BFF" },
];

export default function HomePage() {
  return (
    <>
      <NexusHero />

      {/* NETWORK PULSE */}
      <section id="pulse" className="shell relative scroll-mt-24 py-24 lg:py-32">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <Reveal>
            <SectionHeading eyebrow="Network Pulse" title={<>One community. <span className="text-cyan">Many ways in.</span></>} intro="Every initiative, audience and place below is taken from InteractUp's own website. Hover or tab through to see how they connect." />
            <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8">
              {STATS.map((s) => (
                <div key={s.l} className="border-t border-line pt-4">
                  <dt className="text-sm text-slate">{s.l}</dt>
                  <dd className="font-display text-4xl font-semibold tracking-tight">{s.v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 font-mono text-[11px] text-slate">Everything counted here is taken from interactup.in and mapped in this site.</p>
          </Reveal>
          <Reveal delay={0.1}><NetworkPulse /></Reveal>
        </div>
      </section>

      {/* SIX NODES — editorial index */}
      <section className="relative border-y border-line bg-midnight/40 py-24 lg:py-32">
        <div className="shell">
          <Reveal><SectionHeading eyebrow="The six nodes" title="Everything InteractUp does, mapped as a network." /></Reveal>
          <ol className="mt-14 divide-y divide-line border-y border-line">
            {NODES.map((n, i) => (
              <li key={n.key}>
                <Link href={n.href} data-sound-hover className="group grid grid-cols-[3rem_1fr_auto] items-center gap-4 py-7 transition-colors hover:bg-cosmic/15 sm:grid-cols-[5rem_14rem_1fr_auto] sm:gap-8 sm:px-4">
                  <span className="font-mono text-sm text-slate">0{i + 1}</span>
                  <span className="font-display text-3xl font-semibold tracking-[0.06em] transition-colors sm:text-4xl" style={{ color: n.color }}>{n.label}</span>
                  <span className="col-span-2 col-start-2 text-star/75 sm:col-span-1 sm:col-start-auto">
                    {n.tagline}
                    <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.12em] text-slate">{n.includes.join(" · ")}</span>
                  </span>
                  <ArrowUpRight className="col-start-3 row-start-1 h-6 w-6 text-slate transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-star sm:col-start-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* EXPERIENCES — asymmetric */}
      <section className="shell py-24 lg:py-32">
        <div className="grid gap-6 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <Tilt>
              <Link href="/voice" className="card group relative flex h-full min-h-[420px] flex-col items-start overflow-hidden p-8 sm:p-10">
                <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-cyan/20 blur-3xl" />
                <Mic className="h-8 w-8 text-cyan" aria-hidden />
                <p className="eyebrow mt-8">Voice Studio</p>
                <h3 className="mt-3 max-w-md font-display text-4xl font-semibold leading-tight">30 seconds. One random topic. No hiding.</h3>
                <p className="mt-4 max-w-md text-star/75">Record yourself, watch your waveform live, and get your words-per-minute and filler count — measured honestly, on your device.</p>
                <span className="btn btn-cyan mt-8">Take the challenge <ArrowRight className="h-4 w-4" aria-hidden /></span>
                <div className="mt-auto w-full pt-10" aria-hidden><div className="flex h-16 items-end gap-1">
                  {Array.from({ length: 48 }, (_, i) => (
                    <span key={i} className="flex-1 rounded-full bg-gradient-to-t from-cyan/30 to-cyan" style={{ height: `${18 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 82}%` }} />
                  ))}
                </div></div>
              </Link>
            </Tilt>
          </Reveal>
          <div className="grid gap-6 lg:col-span-5">
            <Reveal delay={0.08}>
              <Link href="/challenges" className="card group block p-8 transition-colors hover:border-solar/50">
                <Sparkles className="h-6 w-6 text-solar" aria-hidden />
                <h3 className="mt-5 font-display text-2xl font-semibold">Challenge Engine</h3>
                <p className="mt-2 text-star/75">Pitch a startup in 60 seconds. Defend an opinion you hate. Explain valuation to a 10-year-old.</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm text-solar">Draw a challenge <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
              </Link>
            </Reveal>
            <Reveal delay={0.16}>
              <Link href="/people" className="card group block p-8 transition-colors hover:border-violet/60">
                <p className="eyebrow !text-violet">People Network</p>
                <h3 className="mt-3 font-display text-2xl font-semibold">Find your circle in three questions.</h3>
                <p className="mt-2 text-star/75">Matched to InteractUp&apos;s real initiatives — with the reasons shown.</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm text-violet">Start matching <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* AUDIENCES */}
      <section className="shell pb-24 lg:pb-32">
        <Reveal><SectionHeading eyebrow="Partner Connect" title="Whoever you are, there's a node for you." /></Reveal>
        <div className="mt-12 grid gap-px overflow-hidden rounded-[1.25rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((a, i) => (
            <Reveal key={a.t} delay={i * 0.06} className="h-full">
              <Link href={a.href} className="group flex h-full flex-col bg-void p-7 transition-colors hover:bg-midnight">
                <span className="h-1 w-10 rounded-full" style={{ background: a.c }} aria-hidden />
                <h3 className="mt-6 font-display text-2xl font-semibold">{a.t}</h3>
                <p className="mt-2 flex-1 text-sm text-star/70">{a.d}</p>
                <span className="mt-6 inline-flex items-center gap-1 text-sm" style={{ color: a.c }}>Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* LIVE FEED */}
      <section className="border-t border-line bg-midnight/30 py-24 lg:py-32">
        <div className="shell">
          <Reveal><SectionHeading eyebrow="NEXUS Live Feed" title="What's happening across the network." intro="Only announcements that are verified as current are shown as current. Everything else lives in the archive." /></Reveal>
          <div className="mt-12"><LiveFeed /></div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden py-28 lg:py-36">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_70%_at_50%_100%,rgba(255,145,77,.22),transparent_70%)]" />
        <div className="mx-auto max-w-4xl px-5 text-center">
          <p className="eyebrow">You don&apos;t have to be great to start</p>
          <h2 className="mt-5 font-display text-[clamp(2.4rem,6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.03em]">…but you have to start to be great.</h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-star/75">InteractUp is free to join. Say hello in the official WhatsApp community, or pick a pathway in the One Connect Hub.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <a href={OFFICIAL.whatsappCommunity} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Join the official WhatsApp</a>
            <Link href="/connect" className="btn btn-ghost">See all 9 pathways</Link>
          </div>
        </div>
      </section>
    </>
  );
}
