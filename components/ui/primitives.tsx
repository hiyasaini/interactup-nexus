"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { X, CheckCircle2, AlertTriangle, PlugZap } from "lucide-react";
import { useSound } from "@/components/layout/SoundProvider";
import { Decode } from "@/components/fx/Decode";
import type { ActionResult } from "@/lib/actions/public";

export function Reveal({ children, delay = 0, className = "", y = 24 }: { children: React.ReactNode; delay?: number; className?: string; y?: number }) {
  // Pure CSS (scroll-driven where supported): visible in the server HTML, no wait for JavaScript.
  return (
    <div className={`reveal ${className}`} style={{ "--ry": `${y}px`, "--rd": `${Math.min(delay, 4) * 4}%` } as React.CSSProperties}>
      {children}
    </div>
  );
}

/** Subtle 3D tilt that follows the pointer. Disabled for reduced motion and touch. */
export function Tilt({ children, className = "", max = 6 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  return (
    <div
      ref={ref}
      className={`transition-transform duration-300 ease-out [transform-style:preserve-3d] ${className}`}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        ref.current.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg)`;
      }}
      onPointerLeave={() => { if (ref.current) ref.current.style.transform = ""; }}
    >
      {children}
    </div>
  );
}

export function Dialog({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const { play } = useSound();
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!open) return;
    play("open");
    lastFocus.current = document.activeElement as HTMLElement;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => ref.current?.querySelector<HTMLElement>("button, a, input, [tabindex]")?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, textarea, select, video, [tabindex]:not([tabindex='-1'])")];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; lastFocus.current?.focus(); play("close"); };
  }, [open, play]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-void/75 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`card rise max-h-[92dvh] w-full overflow-y-auto rounded-b-none p-6 sm:rounded-b-[1.25rem] sm:p-8 ${wide ? "max-w-4xl" : "max-w-xl"}`}
        style={{ animationDuration: ".45s" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-full border border-line p-2 text-slate hover:text-star" aria-label="Close dialog"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Honest result panel for form submissions — never shows success unless the database accepted it. */
export function SubmissionResult({ result, fallback, onReset }: { result: ActionResult; fallback?: { label: string; href: string }; onReset?: () => void }) {
  const { play } = useSound();
  useEffect(() => { play(result.status === "ok" ? "success" : "error"); }, [result.status, play]);
  if (result.status === "ok")
    return (
      <div role="status" className="rounded-2xl border border-cyan/40 bg-cyan/10 p-6">
        <CheckCircle2 className="h-8 w-8 text-cyan" aria-hidden />
        <h3 className="mt-3 font-display text-xl font-semibold">Received — reference {result.reference}</h3>
        <p className="mt-2 text-star/80">Your submission was saved. The InteractUp team reviews submissions and replies by email or WhatsApp.</p>
        {onReset && <button className="btn btn-ghost mt-5" onClick={onReset}>Submit another</button>}
      </div>
    );
  if (result.status === "not-configured")
    return (
      <div role="alert" className="rounded-2xl border border-solar/40 bg-solar/10 p-6">
        <PlugZap className="h-8 w-8 text-solar" aria-hidden />
        <h3 className="mt-3 font-display text-xl font-semibold">Not sent — the database isn&apos;t connected yet</h3>
        <p className="mt-2 text-star/80">
          This deployment has no Supabase backend configured, so nothing was stored. Your answers are still in the form.
          {fallback && " Use the official route below in the meantime."}
        </p>
        {fallback && <a className="btn btn-primary mt-5" href={fallback.href} target="_blank" rel="noopener noreferrer">{fallback.label}</a>}
      </div>
    );
  if (result.status === "error")
    return (
      <div role="alert" className="flex gap-3 rounded-2xl border border-[#ff7a66]/40 bg-[#ff7a66]/10 p-5">
        <AlertTriangle className="h-5 w-5 shrink-0 text-[#ff9b8a]" aria-hidden />
        <div>
          <p>{result.message}</p>
          {fallback && <a className="mt-2 inline-block text-cyan underline" href={fallback.href} target="_blank" rel="noopener noreferrer">{fallback.label}</a>}
        </div>
      </div>
    );
  return null;
}

export function SectionHeading({ eyebrow, title, intro, align = "left" }: { eyebrow: string; title: React.ReactNode; intro?: React.ReactNode; align?: "left" | "center" }) {
  return (
    <div className={align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <Decode as="p" className="eyebrow" text={eyebrow} />
      <h2 className="mt-4 font-display text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.025em] text-balance">{title}</h2>
      {intro && <p className="mt-5 text-lg text-star/75 text-pretty">{intro}</p>}
    </div>
  );
}
