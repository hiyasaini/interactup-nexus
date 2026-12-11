"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { setNavigating } from "@/components/3d/engine/navigating";

/**
 * Immediate feedback for route changes: the moment an internal link is clicked a thin signal
 * starts across the top of the screen, and completes as soon as the new route renders.
 * It never delays navigation; it only shows that the click registered (and pauses WebGL meanwhile).
 */
export function NavProgress() {
  const pathname = usePathname();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const last = useRef(pathname);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      clearTimeout(timer.current);
      setNavigating(true); // 3D canvases stop drawing so the route change gets the main thread
      setState("loading");
      // safety net: if the navigation never completes (cancelled, offline), resume drawing
      timer.current = window.setTimeout(() => { setNavigating(false); setState("idle"); }, 6000);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (pathname === last.current) return;
    last.current = pathname;
    clearTimeout(timer.current);
    setNavigating(false);
    setState("done");
    timer.current = window.setTimeout(() => setState("idle"), 350);
  }, [pathname]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px]">
      <div
        className="h-full origin-left bg-gradient-to-r from-cyan via-violet to-solar shadow-[0_0_10px_rgba(56,217,245,.8)]"
        style={{
          transform: `scaleX(${state === "idle" ? 0 : state === "loading" ? 0.72 : 1})`,
          opacity: state === "idle" ? 0 : 1,
          transition: state === "loading" ? "transform 1.6s cubic-bezier(.1,.7,.2,1), opacity .1s" : state === "done" ? "transform .15s ease-out, opacity .3s .15s" : "none",
        }}
      />
    </div>
  );
}
