"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { detectRenderMode, type RenderMode } from "./renderMode";
import { sceneShown } from "./sceneVisibility";

/**
 * Host for any NEXUS 3D scene.
 *  - Renders nothing heavy on the server: the scene module is passed in as a lazily
 *    imported component, so three.js is downloaded only when a scene is needed.
 *  - Mounts the scene when it comes near the viewport, pauses rendering when it leaves.
 *  - Falls back to the provided HTML/SVG when the device should not run 3D.
 * Important content never lives only inside a scene.
 */
export function Stage({
  render,
  fallback,
  className = "",
  label,
  eager: _eager = false, // eslint-disable-line @typescript-eslint/no-unused-vars -- kept for callers; every scene now mounts after first paint
}: {
  render: (q: Exclude<RenderMode, "2d">, paused: boolean) => ReactNode;
  fallback: ReactNode;
  className?: string;
  /** Short description for assistive tech; the scene itself is decorative/duplicated in HTML. */
  label: string;
  eager?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<RenderMode | "pending">("pending");
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability detection needs the browser
    setMode(detectRenderMode());
    const el = ref.current;
    if (!el) return;
    // The page paints and becomes usable first; the 3D scene mounts in the next idle moment.
    let idle = 0, tid = 0;
    const later = () => {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
      tid = window.setTimeout(() => { if (w.requestIdleCallback) idle = w.requestIdleCallback(() => setNear(true), { timeout: 700 }); else setNear(true); }, 60);
    };
    const ioNear = new IntersectionObserver(([e]) => { if (e.isIntersecting) { ioNear.disconnect(); later(); } }, { rootMargin: "900px" }); // start loading well before it scrolls into view
    const ioVis = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    ioNear.observe(el); ioVis.observe(el);
    const onVis = () => setVisible(document.visibilityState === "visible" && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => { clearTimeout(tid); (window as Window & { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback?.(idle); ioNear.disconnect(); ioVis.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  const live = visible && near && mode !== "2d" && mode !== "pending";
  useEffect(() => { if (!live) return; sceneShown(true); return () => sceneShown(false); }, [live]);
  return (
    <div ref={ref} className={`relative ${className}`} role="group" aria-label={label}>
      {mode === "2d" && fallback}
      {mode !== "2d" && mode !== "pending" && near && render(mode, !visible)}
      {(mode === "pending" || (!near && mode !== "2d")) && (
        <div className="absolute inset-0 grid place-items-center" aria-hidden>
          <span className="h-10 w-10 animate-spin rounded-full border-t-2 border-cyan/70" />
        </div>
      )}
    </div>
  );
}
