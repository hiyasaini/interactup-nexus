import { Suspense } from "react";
import Link from "next/link";
import { Award, ClipboardCheck, FileText, KeyRound, PlugZap, ShieldCheck, Star } from "lucide-react";
import { LoginForm } from "@/app/member/login/LoginForm";
import { whatsappWithText } from "@/data/links";

const INSIDE = [
  { icon: Star, t: "Appreciation points", d: "Citations from the team and your standing on the committee leaderboard." },
  { icon: ClipboardCheck, t: "Tasks & claims", d: "Open appreciation tasks you can claim, and the status of each claim." },
  { icon: Award, t: "Achievements & letters", d: "Verified achievement records and offer-letter requests." },
  { icon: FileText, t: "Peer reviews & Career Vault", d: "Reviews you have written, and resources published for members." },
];

/**
 * The member portal's front door, shown in place (no redirect) to anyone who is not signed in.
 * With no backend connected it says so plainly — sign-in is switched off, never faked.
 */
export function MemberWelcome({ configured, next = "/member" }: { configured: boolean; next?: string }) {
  return (
    <section className="shell pb-24 pt-32 lg:pt-36">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
        <div>
          <p className="eyebrow">Member portal · National Core Committee</p>
          <h1 className="mt-4 font-display text-[clamp(2.4rem,4.4vw,4rem)] font-semibold leading-[1.02] tracking-[-0.02em]">Your work on the committee, <span className="text-cyan">in one place.</span></h1>
          <p className="mt-5 max-w-xl text-lg text-star/75">The portal is for InteractUp&apos;s committee members. Everything in it is private to you and InteractUp&apos;s admins — enforced by the database itself, not just the page.</p>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {INSIDE.map(({ icon: Icon, t, d }) => (
              <li key={t} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                <Icon className="h-5 w-5 text-cyan" aria-hidden />
                <h2 className="mt-3 font-display text-base font-semibold">{t}</h2>
                <p className="mt-1 text-sm text-star/70">{d}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 flex items-start gap-2 text-sm text-slate"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan" aria-hidden /> Not a member yet? Committee accounts are created by InteractUp — there is no public sign-up. <a className="text-cyan hover:underline" href={whatsappWithText("Hi InteractUp! I'd like to know how to join the National Core Committee.")} target="_blank" rel="noopener noreferrer">Ask about joining ↗</a></p>
        </div>

        <div className="lg:pt-4">
          {configured ? (
            <>
              <div className="mb-4 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-slate"><KeyRound className="h-3.5 w-3.5 text-cyan" aria-hidden /> Member sign-in</div>
              <Suspense><LoginForm defaultNext={next} /></Suspense>
            </>
          ) : (
            <div className="card p-7">
              <PlugZap className="h-8 w-8 text-solar" aria-hidden />
              <p className="eyebrow mt-5 !text-solar">Sign-in is switched off here</p>
              <h2 className="mt-2 font-display text-2xl font-semibold">This copy of the site has no member database connected.</h2>
              <p className="mt-3 text-star/75">So there is nothing to sign in to — and no demo login pretends otherwise. Everything else on the site works normally.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/leadership" className="btn btn-ghost !py-2 !text-sm">Meet the committee</Link>
                <Link href="/" className="btn btn-ghost !py-2 !text-sm">Back to the network</Link>
              </div>
              <details className="mt-6 rounded-xl border border-line p-4 text-sm text-star/80">
                <summary className="cursor-pointer text-star">For the site owner: connect the backend</summary>
                <ol className="mt-3 list-decimal space-y-2 pl-5">
                  <li>Create a Supabase project and run the SQL files in <code className="text-cyan">supabase/migrations</code>.</li>
                  <li>Set <code className="text-cyan">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="text-cyan">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.</li>
                  <li>Invite members from Supabase Auth, then promote the first admin with the SQL in the README.</li>
                </ol>
              </details>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
