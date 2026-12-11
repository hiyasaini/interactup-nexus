import type { Metadata } from "next";
import Link from "next/link";
import { LogOut, ShieldAlert } from "lucide-react";
import { getServerSupabase, getSession } from "@/lib/supabase/server";
import { MemberWelcome } from "@/components/layout/MemberWelcome";
import { ActionForm } from "@/components/forms/ActionForm";
import { claimTask, fileAppeal, requestOfferLetter, signOut, submitReview, updateDisplayName } from "@/lib/actions/member";

export const metadata: Metadata = { title: "Member portal", robots: { index: false } };
export const dynamic = "force-dynamic";

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function MemberPage() {
  const s = await getSession();
  // Signed-out visitors get the portal's front door right here — no surprise redirect to another URL
  if (!s.configured) return <MemberWelcome configured={false} />;
  if (!s.userId) return <MemberWelcome configured />;
  const sb = (await getServerSupabase())!;

  // Every query below runs as the signed-in member; RLS returns only their own private rows.
  const [profile, leaderboard, tasks, claims, citations, records, reviews, achievements, offers, vault, directory] = await Promise.all([
    sb.from("profiles").select("display_name, email, role, committee_role, tenures(label), created_at").eq("id", s.userId).single(),
    sb.rpc("leaderboard"),
    sb.from("appreciation_tasks").select("id, title, description, points, allow_team").eq("status", "open").order("created_at", { ascending: false }),
    sb.from("task_claims").select("id, task_id, status, note, created_at, appreciation_tasks(title, points)").eq("member_id", s.userId).order("created_at", { ascending: false }),
    sb.from("appreciation_citations").select("id, points, reason, created_at").eq("member_id", s.userId).order("created_at", { ascending: false }),
    sb.from("accountability_records").select("id, kind, points, reason, appeal_note, appeal_status, created_at").eq("member_id", s.userId).order("created_at", { ascending: false }),
    sb.from("peer_reviews").select("id, rating, feedback, created_at, subject_id").eq("reviewer_id", s.userId).order("created_at", { ascending: false }),
    sb.from("achievement_records").select("id, title, verification_code, issued_at").eq("member_id", s.userId),
    sb.from("offer_letter_requests").select("id, status, created_at").eq("member_id", s.userId).order("created_at", { ascending: false }),
    sb.from("career_vault_items").select("id, title, body, terms_confirmed").eq("is_published", true).order("sort_order"),
    sb.rpc("member_directory"),
  ]);

  const p = profile.data;
  const lb = (leaderboard.data ?? []) as { member_id: string; display_name: string; points: number }[];
  const myRank = lb.findIndex((r) => r.member_id === s.userId) + 1;
  const myPoints = (citations.data ?? []).reduce((a, c) => a + c.points, 0);
  const demeritPoints = (records.data ?? []).filter((r) => r.kind === "demerit").reduce((a, r) => a + r.points, 0);
  const claimedIds = new Set((claims.data ?? []).map((c) => c.task_id));
  const people = ((directory.data ?? []) as { id: string; display_name: string }[]).filter((d) => d.id !== s.userId);
  const nameOf = (id: string) => people.find((x) => x.id === id)?.display_name ?? "Member";

  return (
    <div className="shell pb-24 pt-32">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Member portal</p>
          <h1 className="mt-3 font-display text-5xl font-semibold">{p?.display_name || "Member"}</h1>
          <p className="mt-2 text-slate">{p?.committee_role ?? "Member"}{(p?.tenures as unknown as { label: string } | null)?.label ? ` · Tenure ${(p?.tenures as unknown as { label: string }).label}` : ""} · {p?.email}</p>
        </div>
        <div className="flex gap-2">
          {s.role === "admin" && <Link href="/admin" className="btn btn-cyan !py-2 !text-sm">Admin console</Link>}
          <form action={signOut}><button className="btn btn-ghost !py-2 !text-sm"><LogOut className="h-4 w-4" aria-hidden /> Sign out</button></form>
        </div>
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
        {[["Appreciation points", String(myPoints)], ["Team rank", myRank ? `#${myRank} of ${lb.length}` : "—"], ["Claims pending", String((claims.data ?? []).filter((c) => c.status === "pending").length)], ["Private demerit points", String(demeritPoints)]].map(([k, v]) => (
          <div key={k} className="bg-void p-6"><dt className="text-sm text-slate">{k}</dt><dd className="font-display text-3xl font-semibold">{v}</dd></div>
        ))}
      </dl>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {/* Tasks */}
        <section className="card p-6 lg:col-span-2" aria-labelledby="h-tasks">
          <h2 id="h-tasks" className="font-display text-2xl font-semibold">Appreciation tasks</h2>
          {(tasks.data ?? []).length === 0 ? <p className="mt-3 text-slate">No open tasks right now.</p> : (
            <ul className="mt-4 space-y-3">
              {(tasks.data ?? []).map((t) => (
                <li key={t.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-start justify-between gap-3"><h3 className="font-semibold">{t.title}</h3><span className="shrink-0 font-mono text-sm text-solar">+{t.points}</span></div>
                  {t.description && <p className="mt-1 text-sm text-star/75">{t.description}</p>}
                  {claimedIds.has(t.id) ? <p className="mt-2 text-sm text-cyan">Claimed — see “My claims”.</p> : (
                    <ActionForm action={claimTask} submit="Claim task" variant="ghost">
                      <input type="hidden" name="taskId" value={t.id} />
                      <label className="sr-only" htmlFor={`note-${t.id}`}>Note for the admins</label>
                      <input id={`note-${t.id}`} name="note" className="field mt-3" placeholder="What did you do? (link, proof, teammates)" maxLength={1000} />
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Leaderboard */}
        <section className="card p-6" aria-labelledby="h-lb">
          <h2 id="h-lb" className="font-display text-2xl font-semibold">Team leaderboard</h2>
          <ol className="mt-4 space-y-1.5 text-sm">
            {lb.slice(0, 12).map((r, i) => (
              <li key={r.member_id} className={`flex justify-between rounded-lg px-3 py-2 ${r.member_id === s.userId ? "bg-cyan/15 text-star" : ""}`}><span><span className="mr-2 font-mono text-slate">{i + 1}</span>{r.display_name}</span><span className="font-mono">{r.points}</span></li>
            ))}
          </ol>
        </section>

        {/* My claims + recognition */}
        <section className="card p-6" aria-labelledby="h-claims">
          <h2 id="h-claims" className="font-display text-xl font-semibold">My claims</h2>
          <ul className="mt-3 space-y-2 text-sm">{(claims.data ?? []).length === 0 ? <li className="text-slate">None yet.</li> : (claims.data ?? []).map((c) => (
            <li key={c.id} className="flex justify-between gap-2"><span>{(c as unknown as { appreciation_tasks: { title: string } }).appreciation_tasks?.title}</span><span className={c.status === "approved" ? "text-cyan" : c.status === "rejected" ? "text-[#ff9b8a]" : "text-slate"}>{c.status}</span></li>
          ))}</ul>
        </section>
        <section className="card p-6" aria-labelledby="h-rec">
          <h2 id="h-rec" className="font-display text-xl font-semibold">Recognition history</h2>
          <ul className="mt-3 space-y-2 text-sm">{(citations.data ?? []).length === 0 ? <li className="text-slate">No citations yet.</li> : (citations.data ?? []).map((c) => (
            <li key={c.id}><span className={`font-mono ${c.points >= 0 ? "text-cyan" : "text-solar"}`}>{c.points > 0 ? "+" : ""}{c.points}</span> {c.reason} <span className="text-slate">· {fmt(c.created_at)}</span></li>
          ))}</ul>
        </section>
        <section className="card p-6" aria-labelledby="h-ach">
          <h2 id="h-ach" className="font-display text-xl font-semibold">Achievement records</h2>
          <ul className="mt-3 space-y-2 text-sm">{(achievements.data ?? []).length === 0 ? <li className="text-slate">None issued yet.</li> : (achievements.data ?? []).map((a) => (
            <li key={a.id}>{a.title}<span className="block font-mono text-xs text-slate">Verification {a.verification_code} · {fmt(a.issued_at)}</span></li>
          ))}</ul>
        </section>

        {/* Private accountability */}
        <section className="card p-6 lg:col-span-2" aria-labelledby="h-acc">
          <h2 id="h-acc" className="flex items-center gap-2 font-display text-xl font-semibold"><ShieldAlert className="h-5 w-5 text-solar" aria-hidden /> Private accountability</h2>
          <p className="mt-1 text-xs text-slate">Only you and the admins can see this section.</p>
          <ul className="mt-4 space-y-3">{(records.data ?? []).length === 0 ? <li className="text-sm text-slate">Clean record. 🎉</li> : (records.data ?? []).map((r) => (
            <li key={r.id} className="rounded-xl border border-line p-4 text-sm">
              <div className="flex justify-between"><span className="font-semibold capitalize">{r.kind}{r.kind === "demerit" ? ` · ${r.points} pts` : ""}</span><span className="text-slate">{fmt(r.created_at)}</span></div>
              <p className="mt-1 text-star/80">{r.reason}</p>
              {r.appeal_status ? <p className="mt-2 text-xs text-cyan">Appeal {r.appeal_status}{r.appeal_note ? `: “${r.appeal_note}”` : ""}</p> : (
                <ActionForm action={fileAppeal} submit="File appeal" variant="ghost">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="sr-only" htmlFor={`ap-${r.id}`}>Appeal note</label>
                  <textarea id={`ap-${r.id}`} name="note" rows={2} className="field mt-3" placeholder="Explain your appeal" />
                </ActionForm>
              )}
            </li>
          ))}</ul>
        </section>

        {/* Peer review */}
        <section className="card p-6" aria-labelledby="h-rev">
          <h2 id="h-rev" className="font-display text-xl font-semibold">Peer appreciation</h2>
          <ActionForm action={submitReview} submit="Submit review">
            <label htmlFor="rv-s" className="field-label mt-3">Member</label>
            <select id="rv-s" name="subjectId" className="field" required defaultValue=""><option value="" disabled>Choose…</option>{people.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}</select>
            <label htmlFor="rv-r" className="field-label mt-3">Rating</label>
            <select id="rv-r" name="rating" className="field" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}</select>
            <label htmlFor="rv-f" className="field-label mt-3">Feedback (confidential)</label>
            <textarea id="rv-f" name="feedback" rows={3} className="field" maxLength={1500} />
          </ActionForm>
          <h3 className="mt-6 text-sm text-slate">Submitted reviews</h3>
          <ul className="mt-2 space-y-1 text-sm">{(reviews.data ?? []).map((r) => <li key={r.id}>{"★".repeat(r.rating)} for {nameOf(r.subject_id)} <span className="text-slate">· {fmt(r.created_at)}</span></li>)}</ul>
        </section>

        {/* Career Vault */}
        <section className="card p-6 lg:col-span-2" aria-labelledby="h-vault">
          <h2 id="h-vault" className="font-display text-xl font-semibold">Career Vault</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{(vault.data ?? []).map((v) => (
            <div key={v.id} className="rounded-xl border border-line p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{v.title}</h3>{!v.terms_confirmed && <span className="badge-demo shrink-0">Terms not confirmed</span>}</div><p className="mt-1 text-sm text-star/75">{v.body}</p></div>
          ))}</div>
        </section>
        <section className="card p-6" aria-labelledby="h-offer">
          <h2 id="h-offer" className="font-display text-xl font-semibold">Offer letter</h2>
          <ul className="mt-3 space-y-1 text-sm">{(offers.data ?? []).map((o) => <li key={o.id}>Request · <span className={o.status === "issued" ? "text-cyan" : "text-slate"}>{o.status}</span> · {fmt(o.created_at)}</li>)}</ul>
          <ActionForm action={requestOfferLetter} submit="Request offer letter" variant="cyan">
            <label htmlFor="of-n" className="field-label mt-3">Note (optional)</label>
            <input id="of-n" name="note" className="field" maxLength={600} />
          </ActionForm>
        </section>
        <section className="card p-6 lg:col-span-3" aria-labelledby="h-prof">
          <h2 id="h-prof" className="font-display text-xl font-semibold">Profile</h2>
          <ActionForm action={updateDisplayName} submit="Save name" variant="ghost" className="max-w-md">
            <label htmlFor="pf-dn" className="field-label mt-3">Display name</label>
            <input id="pf-dn" name="displayName" className="field" defaultValue={p?.display_name ?? ""} maxLength={60} />
          </ActionForm>
          <p className="mt-3 text-xs text-slate">Role, tenure and email can only be changed by an admin.</p>
        </section>
      </div>
    </div>
  );
}
