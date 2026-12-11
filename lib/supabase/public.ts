import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

/**
 * Cookie-less anon client for reading *public* content (announcements, directory,
 * opportunities). Keeps those pages statically renderable and cacheable.
 * RLS only exposes rows marked public/published to this role.
 */
export function getPublicSupabase() {
  if (!isSupabaseConfigured()) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
}
