"use client";

import { useSyncExternalStore } from "react";

/**
 * "A route change is in flight." Set the moment an internal link is clicked (NavProgress),
 * cleared when the new route renders. Every WebGL canvas stops drawing while it is set, so a
 * heavy scene (or the opening) never competes with navigation for the main thread.
 */
let navigating = false;
const subs = new Set<() => void>();

export function setNavigating(v: boolean) {
  if (navigating === v) return;
  navigating = v;
  subs.forEach((f) => f());
}

export function useNavigating() {
  return useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f); },
    () => navigating,
    () => false,
  );
}
