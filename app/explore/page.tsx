import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/layout/PageIntro";
import { NexusExplorer } from "@/features/explorer/NexusExplorer";
import { NAV } from "@/data/navigation";

export const metadata: Metadata = {
  title: "NEXUS Explorer",
  description: "Navigate InteractUp as a network of six nodes: Origin, Voice, People, Mind, Build and Impact.",
};

export default function ExplorePage() {
  return (
    <>
      <PageIntro variant="centered" accent="cyan" eyebrow="DISCOVER · NEXUS Explorer" title={<>Pick a node. <span className="text-cyan">Follow the connections.</span></>} lede="Six nodes hold everything InteractUp does. Select one to light up its connections and see where it leads." />
      <section className="shell"><NexusExplorer /></section>
      <section className="shell py-24">
        <h2 className="font-display text-2xl font-semibold">Prefer a plain list?</h2>
        <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {NAV.filter((g) => g.links).map((g) => (
            <div key={g.label}>
              <h3 className="eyebrow !text-slate">{g.label}</h3>
              <ul className="mt-3 space-y-2">{g.links!.map((l) => <li key={l.href}><Link href={l.href} className="hover:text-cyan">{l.label}</Link><span className="block text-xs text-slate">{l.desc}</span></li>)}</ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
