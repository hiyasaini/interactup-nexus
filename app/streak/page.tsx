import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { StreakVault } from "@/features/streak-vault/StreakVault";
import { OFFICIAL } from "@/data/links";

export const metadata: Metadata = {
  title: "Streak Vault — how the certificate ladder works",
  description: "A simulator of InteractUp's certificate streak ladder: win to climb, lose without losing your level.",
};

export default function StreakPage() {
  return (
    <>
      <PageIntro
        accent="solar"
        eyebrow="Streak Vault"
        title={<>Climb. Stumble. <span className="text-solar">Keep your rank.</span></>}
        lede="InteractUp's certificate ladder rewards consistency without punishing a bad day. Try the rules out here before your first weekend showcase."
        aside={
          <div className="card p-6">
            <p className="text-sm text-slate">Ready for a real match?</p>
            <p className="mt-1 font-display text-xl font-semibold">Weekend showcases happen in the official community.</p>
            <a className="btn btn-primary mt-4" href={OFFICIAL.whatsappCommunity} target="_blank" rel="noopener noreferrer">Join the weekend debates</a>
          </div>
        }
      />
      <section className="shell"><StreakVault /></section>
    </>
  );
}
