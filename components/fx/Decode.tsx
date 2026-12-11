"use client";

import { useEffect, useRef, useState } from "react";

const GLYPHS = "01<>/\\=+*#%NEXUS·";

/**
 * Text that "decodes" like an incoming signal when it scrolls into view.
 * The final text is rendered on the server (no layout shift, readable without JS);
 * the effect only runs on the client and is skipped for reduced motion.
 */
export function Decode({ text, className = "", as: Tag = "span" }: { text: string; className?: string; as?: "span" | "p" }) {
  const [out, setOut] = useState(text);
  const ref = useRef<HTMLElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || done.current) return;
      done.current = true;
      const start = performance.now(), dur = 650 + text.length * 12;
      const step = (t: number) => {
        const k = Math.min(1, (t - start) / dur);
        const reveal = Math.floor(k * text.length);
        setOut(text.split("").map((ch, i) => (i < reveal || ch === " " ? ch : GLYPHS[(i * 7 + Math.floor(t / 45)) % GLYPHS.length])).join(""));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [text]);

  return (
    <Tag ref={ref as never} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{out}</span>
    </Tag>
  );
}
