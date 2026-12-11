import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Download } from "lucide-react";
import { getServerSupabase, getSession } from "@/lib/supabase/server";
import { BackendNotice } from "@/components/layout/BackendNotice";
import { ActionForm } from "@/components/forms/ActionForm";
import {
  addCommitteeMember, awardPoints, createTask, decideAppeal, decideOffer, issueRecord, publishAnnouncement,
  reviewClaim, setCommitteeVisibility, setMemberRole, setReviewStatus,
} from "@/lib/actions/admin";

export const metadata: Metadata = { title: "Admin console", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const TABS = ["overview", "members", "tasks", "accountability", "reviews", "directory", "content", "applications", "audit"] as const;
type Tab = (typeof TABS)[number];
const fmt = (d: string) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const s = await getSession();
  if (!s.configured) return <BackendNotice area="admin console" />;
  if (!s.userId) redirect("/member/login?next=/admin");
  if (s.role !== "admin") notFound(); // do not reveal that the console exists
  const sb = (await getServerSupabase())!;
  const tab: Tab = (TABS as readonly string[]).includes((await searchParams).tab ?? "") ? ((await searchParams).tab as Tab) : "overview";

  const { data: members } = await sb.from("profiles").select("id, display_name, email, role, is_active, committee_role").order("display_name");
  const memberOptions = (members ?? []).map((m) => <option key={m.id} value={m.id}>{m.display_name} ({m.email})</option>);
  const name = (id: string) => members?.find((m) => m.id === id)?.display_name ?? id.slice(0, 8);

  return (
    <div className="shell pb-24 pt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow !text-solar">Protected · admins only · every change is audited</p><h1 className="mt-3 font-display text-5xl font-semibold">Admin console</h1></div>
        <Link href="/member" className="btn btn-ghost !py-2 !text-sm">Back to my portal</Link>
      </div>
      <nav aria-label="Admin sections" className="mt-8 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => <Link key={t} href={`/admin?tab=${t}`} aria-current={tab === t ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm capitalize ${tab === t ? "border-cyan text-star" : "border-transparent text-slate hover:text-star"}`}>{t}</Link>)}
      </nav>
      <div className="mt-8">
        {tab === "overview" && <Overview sb={sb} />}
        {tab === "members" && (
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <section className="card overflow-x-auto p-6">
              <h2 className="font-display text-xl font-semibold">Members ({members?.length ?? 0})</h2>
              <table className="mt-4 w-full min-w-[640px] text-sm"><thead className="text-left text-xs text-slate"><tr><th className="py-2">Name</th><th>Email</th><th>Role</th><th>Status</th><th /></tr></thead>
                <tbody className="divide-y divide-line">{(members ?? []).map((m) => (
                  <tr key={m.id}><td className="py-3">{m.display_name}<span className="block text-xs text-slate">{m.committee_role}</span></td><td className="text-slate">{m.email}</td>
                    <td colSpan={3}>
                      <ActionForm action={setMemberRole} submit="Save" variant="ghost" className="flex flex-wrap items-end gap-2 [&>div]:mt-0">
                        <input type="hidden" name="memberId" value={m.id} />
                        <label className="sr-only" htmlFor={`r-${m.id}`}>Role</label>
                        <select id={`r-${m.id}`} name="role" defaultValue={m.role} className="field !w-28 !py-1.5"><option value="member">member</option><option value="admin">admin</option></select>
                        <label className="sr-only" htmlFor={`a-${m.id}`}>Active</label>
                        <select id={`a-${m.id}`} name="active" defaultValue={m.is_active ? "on" : "off"} className="field !w-28 !py-1.5"><option value="on">active</option><option value="off">inactive</option></select>
                      </ActionForm>
                    </td></tr>
                ))}</tbody></table>
              <p className="mt-4 text-xs text-slate">New accounts: invite the person from Supabase → Authentication → Users. A profile is created automatically with the member role.</p>
            </section>
            <section className="card p-6">
              <h2 className="font-display text-xl font-semibold">Award appreciation points</h2>
              <ActionForm action={awardPoints} submit="Award">
                <label className="field-label mt-3" htmlFor="ap-m">Member</label><select id="ap-m" name="memberId" className="field" defaultValue="" required><option value="" disabled>Choose…</option>{memberOptions}</select>
                <label className="field-label mt-3" htmlFor="ap-p">Points (negative to correct)</label><input id="ap-p" name="points" type="number" min={-500} max={500} className="field" required />
                <label className="field-label mt-3" htmlFor="ap-r">Reason</label><input id="ap-r" name="reason" className="field" required />
              </ActionForm>
            </section>
          </div>
        )}
        {tab === "tasks" && <Tasks sb={sb} name={name} />}
        {tab === "accountability" && <Accountability sb={sb} name={name} memberOptions={memberOptions} />}
        {tab === "reviews" && <Reviews sb={sb} name={name} />}
        {tab === "directory" && <Directory sb={sb} />}
        {tab === "content" && <Content sb={sb} />}
        {tab === "applications" && <Applications sb={sb} name={name} />}
        {tab === "audit" && <Audit sb={sb} name={name} />}
      </div>
    </div>
  );
}

type SB = NonNullable<Awaited<ReturnType<typeof getServerSupabase>>>;

async function Overview({ sb }: { sb: SB }) {
  const count = async (t: string, f?: [string, string]) => { let q = sb.from(t).select("*", { count: "exact", head: true }); if (f) q = q.eq(f[0], f[1]); return (await q).count ?? 0; };
  const stats: [string, number][] = [
    ["Members", await count("profiles")], ["Pending claims", await count("task_claims", ["status", "pending"])],
    ["Open appeals", await count("accountability_records", ["appeal_status", "open"])], ["Offer requests", await count("offer_letter_requests", ["status", "pending"])],
    ["New startup ideas", await count("startup_projects", ["review_status", "new"])], ["New university enquiries", await count("institutional_enquiries", ["review_status", "new"])],
    ["New partner enquiries", await count("partner_enquiries", ["review_status", "new"])], ["Newsletter subscribers", await count("newsletter_subscriptions")],
  ];
  return (
    <div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">{stats.map(([k, v]) => <div key={k} className="bg-void p-6"><dt className="text-sm text-slate">{k}</dt><dd className="font-display text-3xl font-semibold">{v}</dd></div>)}</dl>
      <section className="card mt-6 p-6">
        <h2 className="font-display text-xl font-semibold">Export records (CSV)</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {["profiles", "appreciation_citations", "accountability_records", "task_claims", "startup_projects", "institutional_enquiries", "partner_enquiries", "newsletter_subscriptions", "audit_logs"].map((t) => (
            <a key={t} href={`/admin/export/${t}`} className="btn btn-ghost !py-2 !text-sm"><Download className="h-4 w-4" aria-hidden />{t}</a>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate">Exports contain personal data. Store them securely and delete them when no longer needed. Each export is logged.</p>
      </section>
    </div>
  );
}

async function Tasks({ sb, name }: { sb: SB; name: (id: string) => string }) {
  const [{ data: tasks }, { data: claims }] = await Promise.all([
    sb.from("appreciation_tasks").select("id, title, points, status").order("created_at", { ascending: false }),
    sb.from("task_claims").select("id, member_id, note, status, created_at, appreciation_tasks(title, points)").eq("status", "pending").order("created_at"),
  ]);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Pending claims ({claims?.length ?? 0})</h2>
        <ul className="mt-4 space-y-3">{(claims ?? []).map((c) => {
          const t = c.appreciation_tasks as unknown as { title: string; points: number };
          return (
            <li key={c.id} className="rounded-xl border border-line p-4 text-sm">
              <div className="font-semibold">{t?.title} <span className="font-mono text-solar">+{t?.points}</span></div>
              <div className="text-slate">{name(c.member_id)} · {fmt(c.created_at)}</div>
              {c.note && <p className="mt-1 text-star/80">“{c.note}”</p>}
              <div className="flex gap-2">
                <ActionForm action={reviewClaim} submit="Approve" variant="cyan"><input type="hidden" name="claimId" value={c.id} /><input type="hidden" name="decision" value="approve" /></ActionForm>
                <ActionForm action={reviewClaim} submit="Reject" variant="ghost"><input type="hidden" name="claimId" value={c.id} /><input type="hidden" name="decision" value="reject" /></ActionForm>
              </div>
            </li>
          );
        })}{!claims?.length && <li className="text-slate">Nothing to review.</li>}</ul>
      </section>
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Create appreciation task</h2>
        <ActionForm action={createTask} submit="Create task">
          <label className="field-label mt-3" htmlFor="t-t">Title</label><input id="t-t" name="title" className="field" required />
          <label className="field-label mt-3" htmlFor="t-d">Description</label><textarea id="t-d" name="description" rows={2} className="field" />
          <label className="field-label mt-3" htmlFor="t-p">Points</label><input id="t-p" name="points" type="number" min={1} max={500} defaultValue={25} className="field" />
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" name="allowTeam" className="accent-[#38D9F5]" /> Team task</label>
        </ActionForm>
        <h3 className="mt-6 text-sm text-slate">All tasks</h3>
        <ul className="mt-2 space-y-1 text-sm">{(tasks ?? []).map((t) => <li key={t.id}>{t.title} · <span className="font-mono">{t.points}</span> · <span className="text-slate">{t.status}</span></li>)}</ul>
      </section>
    </div>
  );
}

async function Accountability({ sb, name, memberOptions }: { sb: SB; name: (id: string) => string; memberOptions: React.ReactNode }) {
  const { data } = await sb.from("accountability_records").select("*").order("created_at", { ascending: false }).limit(100);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Demerits & warnings</h2>
        <ul className="mt-4 space-y-3 text-sm">{(data ?? []).map((r) => (
          <li key={r.id} className="rounded-xl border border-line p-4">
            <div className="flex justify-between"><span className="font-semibold capitalize">{r.kind} · {name(r.member_id)}{r.kind === "demerit" ? ` · ${r.points} pts` : ""}</span><span className="text-slate">{fmt(r.created_at)}</span></div>
            <p className="mt-1 text-star/80">{r.reason}</p>
            {r.appeal_status === "open" && (
              <div className="mt-3 rounded-lg bg-solar/10 p-3">
                <p className="text-xs text-solar">Open appeal: “{r.appeal_note}”</p>
                <div className="flex gap-2">
                  <ActionForm action={decideAppeal} submit="Uphold appeal" variant="cyan"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value="uphold" /></ActionForm>
                  <ActionForm action={decideAppeal} submit="Dismiss" variant="ghost"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value="dismiss" /></ActionForm>
                </div>
              </div>
            )}
            {r.appeal_status && r.appeal_status !== "open" && <p className="mt-2 text-xs text-slate">Appeal {r.appeal_status}</p>}
          </li>
        ))}{!data?.length && <li className="text-slate">No records.</li>}</ul>
      </section>
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Issue a record</h2>
        <p className="mt-1 text-xs text-slate">Visible only to the member and admins.</p>
        <ActionForm action={issueRecord} submit="Record">
          <label className="field-label mt-3" htmlFor="ir-m">Member</label><select id="ir-m" name="memberId" className="field" defaultValue="" required><option value="" disabled>Choose…</option>{memberOptions}</select>
          <label className="field-label mt-3" htmlFor="ir-k">Type</label><select id="ir-k" name="kind" className="field"><option value="warning">Warning</option><option value="demerit">Demerit</option></select>
          <label className="field-label mt-3" htmlFor="ir-p">Demerit points</label><input id="ir-p" name="points" type="number" min={0} max={100} defaultValue={0} className="field" />
          <label className="field-label mt-3" htmlFor="ir-r">Reason</label><textarea id="ir-r" name="reason" rows={2} className="field" required />
        </ActionForm>
      </section>
    </div>
  );
}

async function Reviews({ sb, name }: { sb: SB; name: (id: string) => string }) {
  const [{ data }, { data: offers }] = await Promise.all([
    sb.from("peer_reviews").select("*").order("created_at", { ascending: false }).limit(100),
    sb.from("offer_letter_requests").select("*").order("created_at", { ascending: false }),
  ]);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Confidential peer reviews</h2>
        <ul className="mt-4 space-y-3 text-sm">{(data ?? []).map((r) => <li key={r.id} className="rounded-xl border border-line p-4"><div>{"★".repeat(r.rating)} <span className="text-slate">for</span> {name(r.subject_id)} <span className="text-slate">by</span> {name(r.reviewer_id)}</div>{r.feedback && <p className="mt-1 text-star/80">{r.feedback}</p>}<div className="text-xs text-slate">{fmt(r.created_at)}</div></li>)}{!data?.length && <li className="text-slate">No reviews.</li>}</ul>
      </section>
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Offer letter requests</h2>
        <ul className="mt-4 space-y-3 text-sm">{(offers ?? []).map((o) => (
          <li key={o.id} className="rounded-xl border border-line p-4">{name(o.member_id)} · <span className={o.status === "pending" ? "text-solar" : "text-slate"}>{o.status}</span>{o.note && <p className="text-star/80">{o.note}</p>}
            {o.status === "pending" && <div className="flex gap-2">
              <ActionForm action={decideOffer} submit="Mark issued" variant="cyan"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="decision" value="issue" /></ActionForm>
              <ActionForm action={decideOffer} submit="Decline" variant="ghost"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="decision" value="decline" /></ActionForm>
            </div>}
          </li>
        ))}{!offers?.length && <li className="text-slate">No requests.</li>}</ul>
      </section>
    </div>
  );
}

async function Directory({ sb }: { sb: SB }) {
  const { data } = await sb.from("committee_members").select("id, display_name, role, is_public, tenures(label)").order("sort_order");
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Leadership directory</h2>
        <p className="mt-1 text-xs text-slate">Publish a profile only after the person has approved their name, role and photo.</p>
        <ul className="mt-4 divide-y divide-line text-sm">{(data ?? []).map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span>{m.display_name} · <span className="text-slate">{m.role} · {(m.tenures as unknown as { label: string } | null)?.label}</span></span>
            <ActionForm action={setCommitteeVisibility} submit="Save" variant="ghost" className="flex items-end gap-2 [&>div]:mt-0">
              <input type="hidden" name="id" value={m.id} />
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="public" defaultChecked={m.is_public} className="accent-[#38D9F5]" /> Public</label>
            </ActionForm>
          </li>
        ))}</ul>
      </section>
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Add member to a tenure</h2>
        <ActionForm action={addCommitteeMember} submit="Add">
          <label className="field-label mt-3" htmlFor="cm-n">Display name</label><input id="cm-n" name="name" className="field" required />
          <label className="field-label mt-3" htmlFor="cm-r">Role</label><input id="cm-r" name="role" className="field" defaultValue="Core Member" required />
          <label className="field-label mt-3" htmlFor="cm-t">Tenure</label><input id="cm-t" name="tenure" className="field" defaultValue="2026–2027" required />
        </ActionForm>
      </section>
    </div>
  );
}

async function Content({ sb }: { sb: SB }) {
  const { data } = await sb.from("announcements").select("id, title, kind, published_at, expires_at, is_published").order("published_at", { ascending: false }).limit(30);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Publish to the Live Feed</h2>
        <p className="mt-1 text-xs text-slate">Set an expiry date: after it passes, the post moves to the archive automatically.</p>
        <ActionForm action={publishAnnouncement} submit="Publish">
          <label className="field-label mt-3" htmlFor="an-k">Type</label><select id="an-k" name="kind" className="field">{["Update", "Fluency chapter", "Meetup", "Workshop", "Application", "Milestone"].map((k) => <option key={k}>{k}</option>)}</select>
          <label className="field-label mt-3" htmlFor="an-t">Title</label><input id="an-t" name="title" className="field" required />
          <label className="field-label mt-3" htmlFor="an-b">Body</label><textarea id="an-b" name="body" rows={3} className="field" required />
          <label className="field-label mt-3" htmlFor="an-e">Current until</label><input id="an-e" name="expiresAt" type="datetime-local" className="field" />
          <label className="field-label mt-3" htmlFor="an-ll">Link label</label><input id="an-ll" name="linkLabel" className="field" />
          <label className="field-label mt-3" htmlFor="an-lu">Link URL (https)</label><input id="an-lu" name="linkUrl" type="url" className="field" />
        </ActionForm>
      </section>
      <section className="card p-6">
        <h2 className="font-display text-xl font-semibold">Recent announcements</h2>
        <ul className="mt-4 space-y-2 text-sm">{(data ?? []).map((a) => <li key={a.id}>{a.title} <span className="text-slate">· {a.kind} · {fmt(a.published_at)} · {a.expires_at && new Date(a.expires_at) > new Date() ? "current" : "archived"}</span></li>)}{!data?.length && <li className="text-slate">None yet.</li>}</ul>
      </section>
    </div>
  );
}

async function Applications({ sb }: { sb: SB; name: (id: string) => string }) {
  const [{ data: st }, { data: inst }, { data: part }] = await Promise.all([
    sb.from("startup_projects").select("*").order("created_at", { ascending: false }).limit(50),
    sb.from("institutional_enquiries").select("*").order("created_at", { ascending: false }).limit(50),
    sb.from("partner_enquiries").select("*").order("created_at", { ascending: false }).limit(50),
  ]);
  const Status = ({ table, id, value, opts }: { table: string; id: string; value: string; opts: string[] }) => (
    <ActionForm action={setReviewStatus} submit="Set" variant="ghost" className="flex items-end gap-2 [&>div]:mt-0">
      <input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`st-${id}`}>Status</label>
      <select id={`st-${id}`} name="status" defaultValue={value} className="field !w-32 !py-1.5">{opts.map((o) => <option key={o}>{o}</option>)}</select>
    </ActionForm>
  );
  return (
    <div className="space-y-6">
      <section className="card p-6"><h2 className="font-display text-xl font-semibold">Startup ideas</h2>
        <ul className="mt-4 divide-y divide-line text-sm">{(st ?? []).map((x) => <li key={x.id} className="py-4"><div className="flex flex-wrap justify-between gap-3"><div><b>{x.project_name}</b> · {x.stage} · {x.founder_name} ({x.email})<p className="text-star/75">{x.problem}</p><p className="text-xs text-slate">Needs: {(x.skills_needed ?? []).join(", ")}{x.deck_path ? " · deck attached (in Storage → pitch-decks)" : ""}</p></div><Status table="startup_projects" id={x.id} value={x.review_status} opts={["new", "reviewing", "matched", "closed"]} /></div></li>)}{!st?.length && <li className="py-3 text-slate">None.</li>}</ul>
      </section>
      <section className="card p-6"><h2 className="font-display text-xl font-semibold">University proposals</h2>
        <ul className="mt-4 divide-y divide-line text-sm">{(inst ?? []).map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-3 py-4"><div><b>{x.institution}</b> · {x.cohort_size} students · {x.days} days · {x.preferred_month}<div className="text-slate">{x.coordinator} · {x.email} · {x.phone}</div></div><Status table="institutional_enquiries" id={x.id} value={x.review_status} opts={["new", "reviewing", "closed"]} /></li>)}{!inst?.length && <li className="py-3 text-slate">None.</li>}</ul>
      </section>
      <section className="card p-6"><h2 className="font-display text-xl font-semibold">Partner enquiries</h2>
        <ul className="mt-4 divide-y divide-line text-sm">{(part ?? []).map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-3 py-4"><div><b>{x.name}</b>{x.organisation ? ` · ${x.organisation}` : ""} · {x.audience} · {x.interest}<p className="text-star/75">{x.message}</p><div className="text-slate">{x.email}</div></div><Status table="partner_enquiries" id={x.id} value={x.review_status} opts={["new", "reviewing", "closed"]} /></li>)}{!part?.length && <li className="py-3 text-slate">None.</li>}</ul>
      </section>
    </div>
  );
}

async function Audit({ sb, name }: { sb: SB; name: (id: string) => string }) {
  const { data } = await sb.from("audit_logs").select("id, actor_id, action, table_name, record_id, created_at").order("created_at", { ascending: false }).limit(200);
  return (
    <section className="card overflow-x-auto p-6">
      <h2 className="font-display text-xl font-semibold">Audit log (latest 200)</h2>
      <table className="mt-4 w-full min-w-[640px] text-sm"><thead className="text-left text-xs text-slate"><tr><th className="py-2">When</th><th>Who</th><th>Action</th><th>Table</th><th>Record</th></tr></thead>
        <tbody className="divide-y divide-line font-mono text-xs">{(data ?? []).map((a) => <tr key={a.id}><td className="py-2">{fmt(a.created_at)}</td><td>{a.actor_id ? name(a.actor_id) : "system"}</td><td>{a.action}</td><td>{a.table_name}</td><td className="text-slate">{a.record_id?.slice(0, 8)}</td></tr>)}</tbody></table>
    </section>
  );
}
