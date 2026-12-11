import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/layout/PageIntro";
import { OpportunityRadar } from "@/features/opportunities/OpportunityRadar";
import { OPPORTUNITIES, type Opportunity } from "@/data/opportunities";
import { getPublicSupabase } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Opportunity Radar",
  description: "Competitions, workshops, wellness sessions, startup challenges and programmes from InteractUp — with honest status labels.",
};
export const revalidate = 300;

/** Admin-published opportunities (if a backend is configured) are merged over the verified static list. */
async function load(): Promise<Opportunity[]> {
  const sb = getPublicSupabase();
  if (!sb) return OPPORTUNITIES;
  const { data } = await sb.from("opportunities").select("*").eq("is_published", true);
  if (!data?.length) return OPPORTUNITIES;
  const fromDb: Opportunity[] = data.map((o) => ({
    id: o.slug, title: o.title, category: o.category, audiences: o.audiences, status: o.status,
    date: o.date_label, mode: o.mode, summary: o.summary, details: o.details,
    cta: { label: o.cta_label, href: o.cta_url }, source: "InteractUp admin",
  }));
  const ids = new Set(fromDb.map((o) => o.id));
  return [...fromDb, ...OPPORTUNITIES.filter((o) => !ids.has(o.id))];
}

export default async function OpportunitiesPage() {
  const items = await load();
  return (
    <>
      <PageIntro
        accent="blue"
        eyebrow="OPPORTUNITIES · Radar"
        title={<>Everything you can <span className="text-[#8fb7ff]">jump into.</span></>}
        lede="Search and filter every InteractUp competition, session and programme. Nothing is marked active unless its status is verified."
      />
      <section className="shell">
        <Suspense fallback={<div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="card h-48 animate-pulse" />)}</div>}>
          <OpportunityRadar items={items} />
        </Suspense>
      </section>
    </>
  );
}
