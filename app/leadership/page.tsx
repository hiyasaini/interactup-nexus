import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { LeadershipDirectory } from "@/features/leadership/LeadershipDirectory";
import { COMMITTEE, PRIVILEGES } from "@/data/leadership";
import { getPublicSupabase } from "@/lib/supabase/public";
import { Reveal, SectionHeading } from "@/components/ui/primitives";
import { whatsappWithText } from "@/data/links";
import type { CommitteeMember } from "@/data/leadership";

export const metadata: Metadata = {
  title: "Leadership Network — National Core Committee",
  description: "InteractUp's National Core Committee directory, by tenure and role.",
};
export const revalidate = 300;

async function loadCommittee(): Promise<{ members: (CommitteeMember & { bio?: string | null; photo?: string | null })[]; verified: boolean }> {
  const sb = getPublicSupabase();
  if (sb) {
    const { data } = await sb.from("committee_members").select("id, display_name, role, bio, photo_url, tenures(label)").eq("is_public", true).order("sort_order");
    if (data?.length) {
      return {
        verified: true,
        members: data.map((m) => ({
          id: m.id,
          name: m.display_name,
          role: m.role,
          tenure: (m.tenures as unknown as { label: string } | null)?.label ?? "",
          verified: false as const,
          bio: m.bio,
          photo: m.photo_url,
        })),
      };
    }
  }
  return { members: COMMITTEE, verified: false };
}

export default async function LeadershipPage() {
  const { members, verified } = await loadCommittee();
  return (
    <>
      <PageIntro
        accent="violet"
        variant="centered"
        eyebrow="NEXUS · The Human Constellation"
        title={<>The people behind the <span className="text-violet">connections.</span></>}
        lede="Meet the leaders building, guiding and growing the InteractUp community."
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate">National Core Committee · Tenure {members[0]?.tenure ?? "2026–2027"} · {members.length} members</p>
      </PageIntro>
      <section className="shell">
        {!verified && (
          <p className="mb-2 flex flex-wrap justify-center text-center items-center gap-x-3 gap-y-1 text-sm text-slate">
            <span className="badge-verify">Source: interactup.in/committee</span>
            Names, roles, portraits and taglines exactly as InteractUp publishes them. No surnames or contact details are shown.
          </p>
        )}
        <LeadershipDirectory members={members} />
      </section>

      <section className="shell py-24">
        <Reveal><SectionHeading eyebrow="Career & executive development" title="What committee members work towards." intro="These privileges are described on the current official site. They are shown here for information only." /></Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PRIVILEGES.map((p) => (
            <div key={p.title} className="card p-6">
              <span className={p.kind === "financial" ? "badge-demo" : "badge-verify"}>{p.kind === "financial" ? "Terms not confirmed" : p.kind === "career" ? "Career" : "Network"}</span>
              <h3 className="mt-4 font-display text-xl font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm text-star/75">{p.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-3xl text-sm text-slate">
          None of these is a guarantee. Financial distributions in particular depend on terms that InteractUp has not published; ask the organisation for written terms before relying on them.
        </p>
        <a className="btn btn-primary mt-8" href={whatsappWithText("Hi InteractUp! I'd like to volunteer and learn about joining the National Core Committee.")} target="_blank" rel="noopener noreferrer">
          Volunteer for the Core Committee
        </a>
      </section>
    </>
  );
}
