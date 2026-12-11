import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { Switchboard } from "@/features/connect/Switchboard";
import { OFFICIAL } from "@/data/links";

export const metadata: Metadata = {
  title: "One Connect Hub — all application pathways",
  description: "All nine official InteractUp application pathways in one place, with who each is for and what it costs.",
};

export default function ConnectPage() {
  return (
    <>
      <PageIntro
        accent="solar"
        eyebrow="One Connect Hub"
        title={<>Nine doors. <span className="text-solar">One switchboard.</span></>}
        lede="Every application route on the official site, gathered here with who it's for and what it costs. Each button opens InteractUp's own form or channel — nothing is re-collected by this site."
        aside={
          <div className="card p-6">
            <p className="text-sm text-slate">Not sure where to start?</p>
            <p className="mt-1 font-display text-xl font-semibold">Ask a community admin directly.</p>
            <a className="btn btn-cyan mt-4" href={OFFICIAL.whatsappContact} target="_blank" rel="noopener noreferrer">WhatsApp {OFFICIAL.whatsappNumberDisplay}</a>
            <p className="mt-3 text-xs text-slate">All student matches are free, as stated on the official portal.</p>
          </div>
        }
      />
      <section className="shell pb-12">
        <Switchboard />
        <p className="mt-8 max-w-3xl text-sm text-slate">
          Links verified against the official site on 7 Dec 2026. Blueprint Syndicate and the Startup pitch-deck submission share one official form.
          If a form is closed or unavailable, message the official WhatsApp number above — that is the organisation&apos;s own enquiry route.
        </p>
      </section>
    </>
  );
}
