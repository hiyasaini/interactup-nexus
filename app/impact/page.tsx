import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageIntro } from "@/components/layout/PageIntro";
import { ImpactMuseum } from "@/features/impact/ImpactMuseum";
import { ImpactCinema } from "@/features/impact/ImpactCinema";

export const metadata: Metadata = {
  title: "Impact Museum — talks, debates, reels and meetups",
  description: "The InteractUp archive: leader talks, speaking battles, workshops, meetups and reels.",
};

const STATS = [
  ["5,000+", "students empowered"],
  ["45+", "premier colleges"],
  ["120+", "speaking & debate showcases"],
  ["400+", "casing outlines solved"],
];

export default function ImpactPage() {
  return (
    <>
      <PageIntro
        variant="stacked"
        accent="solar"
        eyebrow="IMPACT · Museum"
        title={<>Proof, <span className="text-solar">not promises.</span></>}
        lede="Walk through what the community has actually done — the battles, the talks, the meetups — told through InteractUp's own photographs and clips."
      >
        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {STATS.map(([v, l]) => (
            <div key={l}><dt className="text-xs text-slate">{l}</dt><dd className="font-display text-3xl font-semibold">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-3 font-mono text-[11px] text-slate">As stated by InteractUp (2026). <Link href="/leadership" className="text-cyan hover:underline">Meet the committee →</Link></p>
      </PageIntro>
      <ImpactCinema />
      <Suspense><ImpactMuseum /></Suspense>
    </>
  );
}
