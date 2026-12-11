import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { ChallengeEngine } from "@/features/challenge-engine/ChallengeEngine";

export const metadata: Metadata = {
  title: "Challenge Engine",
  description: "Random timed challenges: pitch a startup in 60 seconds, defend an opinion, solve a business problem, explain simply.",
};

export default function ChallengesPage() {
  return (
    <>
      <PageIntro
        variant="stacked"
        accent="solar"
        eyebrow="EXPERIENCE · Challenge Engine"
        title={<>Draw. <span className="text-solar">Think.</span> Go.</>}
        lede="Random prompts against the clock, in the formats InteractUp's debates, casing challenges and showcases use. No account needed."
      />
      <section className="shell"><ChallengeEngine /></section>
    </>
  );
}
