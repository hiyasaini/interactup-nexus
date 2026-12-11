"use client";

import { anySceneVisible } from "@/components/3d/engine/sceneVisibility";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Site-wide interaction layer. "You are a node":
 *  - a drifting constellation behind every page that reacts to the pointer;
 *  - the pointer draws live connection lines to nearby buttons and links;
 *  - presses release a burst of particles in the colour of the control;
 *  - buttons are magnetic, cards light up under the pointer;
 *  - a signal bar tracks reading progress.
 * Everything pauses in background tabs and is reduced to a still frame for
 * reduced-motion users; pointer effects are desktop-only.
 */

const INTERACTIVE = ".btn, .chip, a[href], button, [role=button], [role=tab], [role=radio], [role=switch]";

interface P { x: number; y: number; vx: number; vy: number; r: number; c: string }
interface Burst { x: number; y: number; t: number; color: string; parts: { a: number; v: number; r: number }[] }

function colorFor(el: Element | null) {
  if (!el) return "56,217,245";
  if (el.closest(".btn-primary")) return "255,145,77";
  if (el.closest(".btn-cyan")) return "56,217,245";
  if (el.closest("[class*='violet'], .chip.on")) return "137,91,255";
  return "56,217,245";
}

export function NexusFX() {
  const bgRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const targetsRef = useRef<{ x: number; y: number; w: number; h: number; c: string }[]>([]);
  const refreshTargets = useRef<() => void>(() => {});

  useEffect(() => { const t = setTimeout(() => refreshTargets.current(), 400); return () => clearTimeout(t); }, [pathname]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    // Touch devices get a still constellation (bursts still play on tap): saves battery
    // and keeps the main thread free on phones. Desktop gets the full animated layer.
    const reduce = reduceMotion || !fine;
    const bg = bgRef.current!, fx = fxRef.current!;
    const bctx = bg.getContext("2d")!, fctx = fx.getContext("2d")!;
    let W = 0, H = 0, dpr = 1;
    const mouse = { x: -9999, y: -9999, active: false };
    const cur = { x: -100, y: -100, s: 1, ts: 1 };
    let parts: P[] = [];
    const bursts: Burst[] = [];
    let raf = 0, fxRaf = 0, running = true;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25); // tiny stars and hairlines: extra pixels add cost, not detail
      W = window.innerWidth; H = window.innerHeight;
      for (const c of [bg, fx]) { c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px"; }
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(95, Math.round((W * H) / 15000));
      const cols = ["56,217,245", "137,91,255", "244,245,255"];
      parts = Array.from({ length: n }, (_, i) => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18,
        r: 0.6 + Math.random() * 1.4, c: cols[i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0],
      }));
      refreshTargets.current();
    };

    refreshTargets.current = () => {
      if (!fine || reduce) return;
      const list: typeof targetsRef.current = [];
      document.querySelectorAll(".btn, .chip, #main a[href], [role=tab], [role=radio]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width && r.bottom > -50 && r.top < H + 50 && r.width < 600) list.push({ x: r.left, y: r.top, w: r.width, h: r.height, c: colorFor(el) });
      });
      targetsRef.current = list.slice(0, 160);
    };

    /* ----- background constellation ----- */
    const bands: number[][] = [[], [], [], []];
    const drawBg = () => {
      bctx.clearRect(0, 0, W, H);
      const LINK = 125;
      for (const b of bands) b.length = 0;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (!reduce) {
          p.x += p.vx; p.y += p.vy;
          if (mouse.active) { // gentle gravity towards the pointer
            const dx = mouse.x - p.x, dy = mouse.y - p.y, d2 = dx * dx + dy * dy;
            if (d2 < 220 * 220 && d2 > 400) { p.x += dx * 0.0035; p.y += dy * 0.0035; }
          }
          if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
          if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        }
        for (let j = i + 1; j < parts.length; j++) {
          const q = parts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
          if (d < LINK * LINK) { const b = Math.min(3, Math.floor((Math.sqrt(d) / LINK) * 4)); bands[b].push(p.x, p.y, q.x, q.y); }
        }
        bctx.fillStyle = `rgba(${p.c},0.55)`; bctx.beginPath(); bctx.arc(p.x, p.y, p.r, 0, 7); bctx.fill();
      }
      bctx.lineWidth = 0.7;
      for (let k = 0; k < 4; k++) {
        const b = bands[k]; if (!b.length) continue;
        bctx.strokeStyle = `rgba(56,217,245,${(0.09 * (1 - (k + 0.5) / 4)).toFixed(3)})`;
        bctx.beginPath();
        for (let m = 0; m < b.length; m += 4) { bctx.moveTo(b[m], b[m + 1]); bctx.lineTo(b[m + 2], b[m + 3]); }
        bctx.stroke();
      }
      if (mouse.active && fine && !reduce) {
        // the visitor is a node: link to nearby stars …
        for (const p of parts) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 170) {
            bctx.strokeStyle = `rgba(137,91,255,${0.35 * (1 - d / 170)})`; bctx.lineWidth = 0.9;
            bctx.beginPath(); bctx.moveTo(mouse.x, mouse.y); bctx.lineTo(p.x, p.y); bctx.stroke();
          }
        }
      }
    };

    /* ----- foreground: links to controls, bursts, cursor ----- */
    const drawFx = (t: number) => {
      fctx.clearRect(0, 0, W, H);
      if (mouse.active && fine && !reduce) {
        // … and to nearby opportunities (buttons and links)
        let drawn = 0;
        for (const r of targetsRef.current) {
          const cx = Math.max(r.x, Math.min(mouse.x, r.x + r.w)), cy = Math.max(r.y, Math.min(mouse.y, r.y + r.h));
          const d = Math.hypot(cx - mouse.x, cy - mouse.y);
          if (d > 0 && d < 150 && drawn < 4) {
            drawn++;
            const a = 1 - d / 150;
            const g = fctx.createLinearGradient(mouse.x, mouse.y, cx, cy);
            g.addColorStop(0, `rgba(${r.c},0)`); g.addColorStop(1, `rgba(${r.c},${0.75 * a})`);
            fctx.strokeStyle = g; fctx.lineWidth = 1.2;
            fctx.setLineDash([3, 5]); fctx.lineDashOffset = -t / 40;
            fctx.beginPath(); fctx.moveTo(mouse.x, mouse.y); fctx.lineTo(cx, cy); fctx.stroke();
            fctx.setLineDash([]);
            fctx.fillStyle = `rgba(${r.c},${a})`; fctx.beginPath(); fctx.arc(cx, cy, 2.4, 0, 7); fctx.fill();
          }
        }
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i], age = Math.max(0, (t - b.t) / 650);
        if (age >= 1) { bursts.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - age, 3);
        fctx.strokeStyle = `rgba(${b.color},${0.6 * (1 - age)})`; fctx.lineWidth = 1.5;
        fctx.beginPath(); fctx.arc(b.x, b.y, 6 + e * 46, 0, 7); fctx.stroke();
        for (const p of b.parts) {
          const d = e * p.v;
          fctx.fillStyle = `rgba(${b.color},${1 - age})`;
          fctx.beginPath(); fctx.arc(b.x + Math.cos(p.a) * d, b.y + Math.sin(p.a) * d, p.r * (1 - age * 0.6), 0, 7); fctx.fill();
        }
      }
    };

    let lastBg = 0, fxDirty = true;
    const loop = (t: number) => {
      if (!running) return;
      if (!anySceneVisible() && t - lastBg > 32) { lastBg = t; drawBg(); } // ~30 fps drift; paused while a 3D scene has the GPU
      if (mouse.active || bursts.length) { drawFx(t); fxDirty = true; } else if (fxDirty) { fctx.clearRect(0, 0, W, H); fxDirty = false; }
      const c = cursorRef.current;
      if (c && fine && !reduce) {
        cur.x += (mouse.x - cur.x) * 0.22; cur.y += (mouse.y - cur.y) * 0.22; cur.s += (cur.ts - cur.s) * 0.2;
        c.style.transform = `translate3d(${cur.x}px,${cur.y}px,0) translate(-50%,-50%) scale(${cur.s})`;
      }
      raf = requestAnimationFrame(loop);
    };
    const fxOnly = (t: number) => { drawFx(t); if (bursts.length) fxRaf = requestAnimationFrame(fxOnly); else fctx.clearRect(0, 0, W, H); };

    /* ----- events ----- */
    let lastRefresh = 0, lastScrollRefresh = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
      const now = performance.now();
      if (now - lastRefresh > 250) { lastRefresh = now; refreshTargets.current(); }
      const el = (e.target as Element)?.closest?.(INTERACTIVE);
      const c = cursorRef.current;
      if (c) { c.dataset.hot = el ? "1" : ""; c.style.setProperty("--c", colorFor(el)); }
      cur.ts = el ? 1.9 : 1;
      // magnetic buttons
      const btn = (e.target as Element)?.closest?.(".btn") as HTMLElement | null;
      document.querySelectorAll<HTMLElement>(".btn[data-mag]").forEach((b) => { if (b !== btn) { b.style.transform = ""; delete b.dataset.mag; } });
      if (btn && !reduce) {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
        btn.dataset.mag = "1";
      }
      // card spotlight
      const card = (e.target as Element)?.closest?.(".card") as HTMLElement | null;
      if (card) { const r = card.getBoundingClientRect(); card.style.setProperty("--mx", `${e.clientX - r.left}px`); card.style.setProperty("--my", `${e.clientY - r.top}px`); }
    };
    const onLeave = () => { mouse.active = false; cur.ts = 0; };
    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element)?.closest?.(INTERACTIVE);
      if (!el || reduceMotion) { cur.ts = 0.8; return; }
      cur.ts = 1.3;
      bursts.push({ x: e.clientX, y: e.clientY, t: performance.now(), color: colorFor(el), parts: Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * Math.PI * 2 + Math.random() * 0.3, v: 26 + Math.random() * 38, r: 1 + Math.random() * 1.8 })) });
      if (reduce) { cancelAnimationFrame(fxRaf); fxRaf = requestAnimationFrame(fxOnly); }
    };
    const onUp = () => { cur.ts = 1.9; };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      const now = performance.now(); // measuring every button on every scroll event forced a layout per event
      if (now - lastScrollRefresh > 250) { lastScrollRefresh = now; requestAnimationFrame(() => refreshTargets.current()); }
    };
    const onVis = () => {
      running = document.visibilityState === "visible" && !reduce;
      cancelAnimationFrame(raf);
      if (running) raf = requestAnimationFrame(loop);
    };

    const start = () => {
      resize(); onScroll();
      if (reduce) drawBg(); else raf = requestAnimationFrame(loop);
    };
    // Start after the page has painted and the main thread is idle (protects LCP).
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const idle = w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 1200);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      running = false; cancelAnimationFrame(raf); cancelAnimationFrame(fxRaf);
      if (w.cancelIdleCallback) w.cancelIdleCallback(idle); else clearTimeout(idle);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <>
      <canvas ref={bgRef} className="pointer-events-none fixed inset-0 z-0" aria-hidden />
      <canvas ref={fxRef} className="pointer-events-none fixed inset-0 z-[95]" aria-hidden />
      <div ref={cursorRef} className="nexus-cursor pointer-events-none fixed left-0 top-0 z-[96] hidden" aria-hidden />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]" aria-hidden>
        <div ref={barRef} className="signal-bar h-full origin-left" style={{ transform: "scaleX(0)" }} />
      </div>
    </>
  );
}
