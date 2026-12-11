import { NextResponse, type NextRequest } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

/** Exchanges the magic-link code for a session, then returns to a same-site path only. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = req.nextUrl.searchParams.get("next") ?? "/member";
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/member";
  const sb = await getServerSupabase();
  if (sb && code) await sb.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL(safe, req.url));
}
