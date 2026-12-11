"use client";

import { useEffect } from "react";

/**
 * Route transition: each page arrives like a signal coming into focus, with a beam of
 * light sweeping down from the top. Skipped on the very first load (so the initial
 * paint and LCP are not delayed) and for reduced-motion users (CSS media query).
 * Uses CSS animations that end at `transform: none; filter: none`, so fixed-position
 * dialogs inside pages keep working.
 */
let hydrated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const animate = hydrated;
  useEffect(() => { hydrated = true; }, []);
  return (
    <>
      {animate && <div aria-hidden className="page-beam pointer-events-none fixed inset-x-0 top-0 z-[70] h-[45vh]" />}
      <div className={animate ? "page-in" : undefined}>{children}</div>
    </>
  );
}
