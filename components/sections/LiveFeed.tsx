import { Archive, Radio } from "lucide-react";
import { STATIC_ANNOUNCEMENTS, type Announcement } from "@/data/announcements";
import { getPublicSupabase } from "@/lib/supabase/public";
import { NewsletterForm } from "./NewsletterForm";

/**
 * NEXUS LIVE FEED. Reads published announcements from Supabase (admin-managed).
 * An announcement counts as current only while `expires_at` is in the future;
 * older ones are shown in an archive. Without a backend, the verified May 2026
 * posts from the official site are shown — always as archived.
 */
async function loadFeed(): Promise<{ items: Announcement[]; source: "database" | "static" }> {
  const sb = getPublicSupabase();
  if (!sb) return { items: STATIC_ANNOUNCEMENTS, source: "static" };
  const { data, error } = await sb
    .from("announcements")
    .select("id, kind, title, body, published_at, expires_at, link_label, link_url")
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .limit(12);
  if (error || !data?.length) return { items: STATIC_ANNOUNCEMENTS, source: "static" };
  const now = Date.now();
  return {
    source: "database",
    items: data.map((a) => ({
      id: a.id,
      kind: a.kind,
      title: a.title,
      body: a.body,
      published: a.published_at,
      status: a.expires_at && new Date(a.expires_at).getTime() > now ? "current" : "archived",
      link: a.link_url ? { label: a.link_label ?? "Open", href: a.link_url } : undefined,
    })),
  };
}

const fmt = (d: string) => new Date(d.length === 7 ? `${d}-01` : d).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export async function LiveFeed() {
  const { items, source } = await loadFeed();
  const current = items.filter((i) => i.status === "current");
  const archived = items.filter((i) => i.status === "archived");
  return (
    <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <div className="flex items-center gap-3">
          <Radio className="h-5 w-5 text-solar" aria-hidden />
          <h3 className="font-display text-xl font-semibold">Current announcements</h3>
        </div>
        {current.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-line p-6 text-star/75">
            <p className="font-medium text-star">No verified current announcements right now.</p>
            <p className="mt-1 text-sm">New schedules, chapters and openings are posted in the official WhatsApp community first. Subscribe below to hear about them.</p>
          </div>
        ) : (
          <ul className="mt-5 space-y-4">
            {current.map((a) => <FeedItem key={a.id} a={a} />)}
          </ul>
        )}
        <div className="mt-10 flex items-center gap-3">
          <Archive className="h-5 w-5 text-slate" aria-hidden />
          <h3 className="font-display text-xl font-semibold">Archive</h3>
          {source === "static" && <span className="badge-verify">From the official site · not current</span>}
        </div>
        <ul className="mt-5 space-y-4">{archived.map((a) => <FeedItem key={a.id} a={a} />)}</ul>
      </div>
      <aside className="card h-fit p-6 lg:sticky lg:top-28">
        <p className="eyebrow">Newsletter</p>
        <h3 className="mt-3 font-display text-2xl font-semibold">Get the next opening first</h3>
        <p className="mt-2 text-sm text-star/75">Fluency slots, chapter meetups and application windows, sent when they are announced. No spam.</p>
        <NewsletterForm />
      </aside>
    </div>
  );
}

function FeedItem({ a }: { a: Announcement }) {
  return (
    <li className={`card relative p-5 ${a.status === "archived" ? "opacity-80" : ""}`}>
      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-slate">
        <span className={a.status === "current" ? "text-solar" : ""}>{a.status === "current" ? "● Current" : "Archived"}</span>
        <span>·</span><span>{a.kind}</span><span>·</span><time dateTime={a.published}>{fmt(a.published)}</time>
      </div>
      <h4 className="mt-2 font-display text-lg font-semibold">{a.title}</h4>
      <p className="mt-1 text-sm text-star/75">{a.body}</p>
      {a.link && (
        <a href={a.link.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-cyan hover:underline">{a.link.label} ↗</a>
      )}
    </li>
  );
}
