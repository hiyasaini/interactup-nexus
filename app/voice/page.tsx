import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/layout/PageIntro";
import { VoiceStudio } from "@/features/voice-studio/VoiceStudio";
import { INITIATIVES } from "@/data/initiatives";

export const metadata: Metadata = {
  title: "Voice Studio — the 30-second speaking challenge",
  description: "Get a random topic, speak for 30 seconds and see your pace, filler words and transcript. Recordings stay on your device.",
};

export default function VoicePage() {
  const voice = INITIATIVES.filter((i) => i.node === "voice");
  return (
    <>
      <PageIntro
        variant="centered"
        accent="cyan"
        eyebrow="VOICE · Voice Studio"
        title={<>Thirty seconds. <span className="text-cyan">Say it anyway.</span></>}
        lede="A random topic, a countdown and an honest scorecard. Practise the impromptu speaking InteractUp trains every weekend."
      />
      <section className="shell"><VoiceStudio /></section>
      <section className="shell py-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]">
        <div>
          <p className="eyebrow">After the booth</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,3vw,2.8rem)] font-semibold leading-tight">Keep going with real people</h2>
        </div>
        <div className="grid gap-8 md:grid-cols-3">
          {voice.map((i) => (
            <div key={i.id} className="plate">
              <p className="font-mono text-xs text-cyan">{i.cadence} · {i.cost}</p>
              <h3 className="mt-2 font-display text-xl font-semibold">{i.name}</h3>
              <p className="mt-2 text-sm text-star/75">{i.summary}</p>
              <a href={i.applyUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm text-cyan hover:underline">Apply ↗</a>
            </div>
          ))}
        </div>
        </div>
        <p className="mt-10 text-sm text-slate">Want a longer format? Try the <Link className="text-cyan underline underline-offset-4" href="/challenges">Challenge Engine</Link>.</p>
      </section>
    </>
  );
}
