import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSession } from "@/lib/supabase/server";
import { MemberWelcome } from "@/components/layout/MemberWelcome";

export const metadata: Metadata = { title: "Member sign-in", robots: { index: false } };

export default async function LoginPage() {
  if (!isSupabaseConfigured()) return <MemberWelcome configured={false} />;
  const s = await getSession();
  if (s.userId) redirect("/member"); // already signed in: straight to the portal
  return <MemberWelcome configured />;
}
