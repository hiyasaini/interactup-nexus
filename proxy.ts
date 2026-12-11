import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Runs before /member and /admin routes.
 *  - Refreshes the Supabase session cookie.
 *  - Sends signed-out visitors of the admin console to the sign-in page. The member portal itself
 *    shows its own sign-in in place (no redirect), so visitors are never bounced unexpectedly.
 * Role checks (admin vs member) are enforced again on the server in each page and
 * server action, and finally by Row Level Security in the database.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const response = NextResponse.next({ request });
  if (!url || !key) return response; // pages render a "backend not configured" state

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => response.cookies.set(name, value, options)),
    },
  });
  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const isLogin = path === "/member/login";
  if (!data.user && !isLogin && path.startsWith("/admin")) {
    const to = request.nextUrl.clone();
    to.pathname = "/member/login";
    to.searchParams.set("next", path);
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = { matcher: ["/member/:path*", "/admin/:path*"] };
