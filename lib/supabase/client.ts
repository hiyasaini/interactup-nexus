"use client";

import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

let client: ReturnType<typeof createBrowserClient> | null = null;

/** Browser client (anon key only). Returns null when Supabase is not configured. */
export function getBrowserSupabase() {
  if (!isSupabaseConfigured()) return null;
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return client;
}
