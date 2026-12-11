import { PlugZap } from "lucide-react";

/** Shown on protected routes when Supabase isn't configured. Never fakes a login. */
export function BackendNotice({ area }: { area: string }) {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-36 lg:px-8">
      <div className="card p-8">
        <PlugZap className="h-10 w-10 text-solar" aria-hidden />
        <p className="eyebrow mt-6 !text-solar">Backend not configured</p>
        <h1 className="mt-3 font-display text-4xl font-semibold">The {area} needs its database.</h1>
        <p className="mt-4 text-star/80">
          This deployment has no Supabase project connected, so sign-in is switched off. There is no demo login: accounts,
          roles and private records only exist once the real backend is configured.
        </p>
        <ol className="mt-6 list-decimal space-y-2 pl-5 text-sm text-star/80">
          <li>Create a Supabase project and run the SQL files in <code className="text-cyan">supabase/migrations</code>.</li>
          <li>Set <code className="text-cyan">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="text-cyan">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.</li>
          <li>Invite members from Supabase Auth, then promote the first admin with the SQL in the README.</li>
        </ol>
      </div>
    </section>
  );
}
