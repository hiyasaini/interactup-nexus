import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

/**
 * Server-side Supabase client bound to the visitor's session cookies.
 * Uses the public anon key only — every query runs under Row Level Security
 * as the signed-in user (or anonymous). The service-role key is never used here.
 */
export async function getServerSupabase() {
  if (!isSupabaseConfigured()) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are refreshed by proxy.ts instead.
        }
      },
    },
  });
}

export type Role = "member" | "admin";

export interface SessionInfo {
  configured: boolean;
  userId: string | null;
  email: string | null;
  role: Role | null;
}

/** Reads the session and the caller's role from `profiles` (RLS: users can read their own row). */
export async function getSession(): Promise<SessionInfo> {
  const sb = await getServerSupabase();
  if (!sb) return { configured: false, userId: null, email: null, role: null };
  const { data } = await sb.auth.getUser();
  const user = data.user;
  if (!user) return { configured: true, userId: null, email: null, role: null };
  const { data: profile } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { configured: true, userId: user.id, email: user.email ?? null, role: (profile?.role as Role) ?? "member" };
}
