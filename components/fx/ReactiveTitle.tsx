"use client";

import { Fragment, useEffect, useRef } from "react";

/**
 * Headline whose letters respond to the pointer like nodes in a field:
 * letters near the cursor lift, glow and tint towards cyan.
 * Rendered as plain text for screen readers (aria-label) and without JS.
 */
function lerpHex(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

export function ReactiveTitle({ lines, className = "" }: { lines: { text: string; className?: string; gradient?: [string, string] }[]; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const h = ref.current;
    if (!h || !window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const chars = [...h.querySelectorAll<HTMLSpanElement>("[data-ch]")];
    let rects: { x: number; y: number }[] = [];
    const measure = () => { rects = chars.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); };
    let raf = 0;
    let mx = -9999, my = -9999;
    const apply = () => {
      raf = 0;
      chars.forEach((c, i) => {
        const d = Math.hypot(rects[i].x - mx, rects[i].y - my);
        const k = Math.max(0, 1 - d / 190);
        c.style.transform = k ? `translateY(${(-k * 14).toFixed(1)}px) scale(${(1 + k * 0.08).toFixed(3)})` : "";
        c.style.textShadow = k > 0.05 ? `0 0 ${Math.round(k * 28)}px rgba(56,217,245,${(k * 0.85).toFixed(2)})` : "";
        const base = c.dataset.base || "";
        c.style.color = k > 0.35 ? `color-mix(in srgb, #8FF3FF ${Math.round(k * 70)}%, ${base || "#F4F5FF"})` : base;
      });
    };
    const onMove = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(apply); };
    const onLeave = () => { mx = my = -9999; if (!raf) raf = requestAnimationFrame(apply); };
    measure();
    const t = setTimeout(measure, 1200); // after fonts and entrance animation settle
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    h.addEventListener("pointerleave", onLeave);
    return () => {
      clearTimeout(t); cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure);
      window.removeEventListener("pointermove", onMove); h.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <h1 ref={ref} className={className}>
      <span className="sr-only">{lines.map((l) => l.text).join(" ")}</span>
      {lines.map((l, li) => (
        <span key={li} className={l.className} aria-hidden>
          {l.text.split(" ").map((word, wi, arr) => (
            <Fragment key={wi}>
            <span className="inline-block whitespace-nowrap">
              {[...word].map((ch, ci) => {
                const total = l.text.replace(/ /g, "").length;
                const idx = l.text.split(" ").slice(0, wi).join("").length + ci;
                const base = l.gradient ? lerpHex(l.gradient[0], l.gradient[1], total > 1 ? idx / (total - 1) : 0) : undefined;
                return <span key={ci} data-ch data-base={base} style={base ? { color: base } : undefined} className="inline-block transition-[transform,text-shadow,color] duration-300 ease-out will-change-transform">{ch}</span>;
              })}
            </span>
            {wi < arr.length - 1 && " "}
            </Fragment>
          ))}
          {li < lines.length - 1 && " "}
        </span>
      ))}
    </h1>
  );
}
