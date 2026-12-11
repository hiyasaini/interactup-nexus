"use client";

import { useEffect, useMemo, useRef } from "react";
import { NODES, type NexusNode } from "@/data/navigation";
import { bezier, buildNeuralGraph, CUES, HOLD_AT, INTRO_SPEED, fitDistance, introDistance, introShift, SIZES, SKIP_TO, TIMELINE } from "./graph";

/**
 * Lightweight Canvas 2D version of the opening for phones, devices without
 * WebGL, and visitors who prefer reduced motion (drawn once, fully formed).
 * Same graph, same timeline, a fraction of the cost.
 */
export interface NeuralCanvas2DProps {
  animated: boolean;
  startAt: number;
  freezeAt?: number | null;
  skipRef: React.RefObject<boolean>;
  onStage: (stage: number) => void;
  onCue: (name: string, i?: number) => void;
  holdRef: React.RefObject<boolean>;
  hovered: string | null;
  onHover: (key: string | null) => void;
  onSelect: (node: NexusNode) => void;
  onPulse?: () => void;
  scrollRef: React.RefObject<number>;
  paused: boolean;
  labelRefs: React.RefObject<(HTMLElement | null)[]>;
  frame: { zone: number; center: number; textEdge: number };
}

const STAGES = [TIMELINE.seed, TIMELINE.particles, TIMELINE.connect, TIMELINE.expand, TIMELINE.clusters, TIMELINE.identity, TIMELINE.settled];
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (c: Float32Array | number[], i: number) => `rgb(${Math.round(c[i] * 255)},${Math.round(c[i + 1] * 255)},${Math.round(c[i + 2] * 255)})`;

export function NeuralCanvas2D(props: NeuralCanvas2DProps) {
  const { animated, startAt, freezeAt, skipRef, onStage, onCue, holdRef, hovered, onHover, onSelect, onPulse, scrollRef, paused, labelRefs, frame } = props;
  const frameRef = useRef(frame);
  useEffect(() => { frameRef.current = frame; });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const g = useMemo(() => buildNeuralGraph(SIZES.lite, 11), []);
  const live = useRef({ hovered, paused, onStage, onCue, onHover, onSelect, onPulse });
  const redraw = useRef<() => void>(() => {});
  useEffect(() => { live.current = { hovered, paused, onStage, onCue, onHover, onSelect, onPulse }; if (!animated) redraw.current(); });

  const pulses = useMemo(() => {
    let seed = 99;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const n = g.edges.length / 2;
    return Array.from({ length: 70 }, () => { const e = Math.floor(r() * n); return { e, off: r(), speed: 0.5 + r() * 0.8 }; });
  }, [g]);
  const dust = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ x: ((i * 0.6180339) % 1), y: ((i * 0.7548776) % 1), s: 0.4 + ((i * 7) % 10) / 9, a: 0.08 + ((i * 13) % 10) / 60 })), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, dpr = 1, raf = 0, last = performance.now();
    let t = animated ? startAt : TIMELINE.settled + 2;
    let stage = -1;
    let yaw = 0, drift = 0, pitch = 0;
    let cueIdx = CUES.findIndex((c) => c.t > t); if (cueIdx < 0) cueIdx = CUES.length;
    const pointer = { x: -9999, y: -9999, on: 0 };
    let wave = { x: 0, y: 0, t: -99, gain: 1, core: false };
    const proj = new Float32Array(g.count * 3); // x, y, scale
    const colors = Array.from({ length: g.count }, (_, i) => rgb(g.color, i * 3)); // built once, not per frame
    // Pre-rendered glow sprites (one per quantised colour): far cheaper to paint than gradients or large arcs.
    const sprite = (css: string, size = 32) => {
      const c = document.createElement("canvas"); c.width = c.height = size;
      const x = c.getContext("2d")!; const gr = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, css); gr.addColorStop(0.35, css.replace("rgb(", "rgba(").replace(")", ",0.35)")); gr.addColorStop(1, css.replace("rgb(", "rgba(").replace(")", ",0)"));
      x.fillStyle = gr; x.fillRect(0, 0, size, size); return c;
    };
    const q = (v: number) => Math.round(v * 15) * 17;
    const spriteCache = new Map<string, HTMLCanvasElement>();
    const sprites = Array.from({ length: g.count }, (_, i) => {
      const key = `rgb(${q(g.color[i * 3])},${q(g.color[i * 3 + 1])},${q(g.color[i * 3 + 2])})`;
      let sp = spriteCache.get(key); if (!sp) { sp = sprite(key); spriteCache.set(key, sp); } return sp;
    });
    const hubSprites = NODES.map((n) => {
      const c = document.createElement("canvas"); c.width = c.height = 96;
      const x = c.getContext("2d")!; const gr = x.createRadialGradient(48, 48, 0, 48, 48, 48);
      gr.addColorStop(0, n.color + "66"); gr.addColorStop(0.5, n.color + "22"); gr.addColorStop(1, n.color + "00");
      x.fillStyle = gr; x.fillRect(0, 0, 96, 96); return c;
    });
    const coreSprite = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 128;
      const x = c.getContext("2d")!; const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,241,226,1)"); gr.addColorStop(0.25, "rgba(159,232,255,0.38)"); gr.addColorStop(1, "rgba(106,91,255,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return c;
    })();
    const hubScreen = NODES.map(() => ({ x: 0, y: 0, s: 0 }));

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1 : 1.5);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!animated) draw();
    };

    const project = (x: number, y: number, z: number, dist: number, camY: number, f: number, cx: number, cy: number, out: { x: number; y: number; s: number }) => {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const rx = x * c + z * s, rz0 = -x * s + z * c;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const ry = y * cp - rz0 * sp, rz = y * sp + rz0 * cp;
      const depth = Math.max(0.3, dist - rz);
      const k = f / depth;
      out.x = cx + rx * k; out.y = cy - (ry - camY) * k; out.s = k;
    };
    const tmp = { x: 0, y: 0, s: 0 }, tmp2 = { x: 0, y: 0, s: 0 };

    function draw() {
      ctx!.clearRect(0, 0, w, h);
      const sc = scrollRef.current ?? 0;
      const fr = frameRef.current;
      const dist = introDistance(t, fitDistance(w / Math.max(1, h), fr.zone)) + sc * 9;
      const camY = sc * 3;
      // Phones are tall: zoom so the whole ring still fits the width
      const f = h / 2 / Math.tan((50 * Math.PI) / 360);
      const cx = w * (0.5 + introShift(t, fr.center - 0.5)), cy = h * 0.5;
      const hov = live.current.hovered ? NODES.findIndex((n) => n.key === live.current.hovered) + 1 : -1;
      ctx!.globalCompositeOperation = "lighter";

      // depth particles
      const dustOn = smooth(0.8, 3.6, t);
      for (const d of dust) {
        ctx!.fillStyle = `rgba(56,217,245,${(d.a * dustOn).toFixed(3)})`;
        ctx!.beginPath(); ctx!.arc(d.x * w, d.y * h, d.s, 0, Math.PI * 2); ctx!.fill();
      }

      // core glow
      const grow = smooth(TIMELINE.axons - 0.4, TIMELINE.clusters + 1.6, t);
      const seed = smooth(0, 0.6, t);
      project(0, 0, 0, dist, camY, f, cx, cy, tmp);
      const coreR = Math.min(70, (0.35 + grow * 1.1) * tmp.s * 0.6);
      const cr = Math.max(4, coreR * 2.4);
      ctx!.globalAlpha = 0.95 * seed;
      const wa = t - wave.t;
      const bloom = wave.core && wa >= 0 && wa < 2 ? Math.exp(-wa * 3) * wave.gain : 0;
      ctx!.globalAlpha = Math.min(1, 0.95 * seed * (1 + bloom * 0.5));
      ctx!.drawImage(coreSprite, tmp.x - cr * (1 + bloom * 0.3), tmp.y - cr * (1 + bloom * 0.3), cr * 2 * (1 + bloom * 0.3), cr * 2 * (1 + bloom * 0.3));
      // the first pulse (and an echo) expanding from the single point of light
      for (const [start, amp] of [[TIMELINE.pulse, 0.9], [1.9, 0.45]] as const) {
        const k = (t - start) / 1.6;
        if (k > 0 && k < 1) {
          ctx!.globalAlpha = (1 - k) * amp; ctx!.strokeStyle = "rgb(159,240,255)"; ctx!.lineWidth = 1.5;
          ctx!.beginPath(); ctx!.arc(tmp.x, tmp.y, 8 + k * Math.min(w, h) * 0.32, 0, Math.PI * 2); ctx!.stroke();
          ctx!.lineWidth = 1;
        }
      }
      ctx!.globalAlpha = 1;
      // soft coloured light inside each cluster
      NODES.forEach((n, i) => {
        const ax = g.axons[i];
        const appear = smooth(ax.birth + ax.dur, ax.birth + ax.dur + 1.2, t);
        if (appear <= 0) return;
        const hub = g.hubs[i + 1];
        project(hub[0], hub[1], hub[2], dist, camY, f, cx, cy, tmp2);
        const gr = Math.min(140, 3.2 * tmp2.s);
        ctx!.globalAlpha = appear * (hov === i + 1 ? 0.5 : 0.28);
        ctx!.drawImage(hubSprites[i], tmp2.x - gr, tmp2.y - gr, gr * 2, gr * 2);
      });
      ctx!.globalAlpha = 1;

      if (wave.core) { wave.x = tmp.x; wave.y = tmp.y; }
      // project nodes
      for (let i = 0; i < g.count; i++) {
        project(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], dist, camY, f, cx, cy, tmp);
        proj[i * 3] = tmp.x; proj[i * 3 + 1] = tmp.y; proj[i * 3 + 2] = tmp.s;
      }

      // axons
      ctx!.lineWidth = 1;
      for (const a of g.axons) {
        const prog = clamp01((t - a.birth) / a.dur);
        if (prog <= 0) continue;
        const lit = hov > 0 && (a.from === hov || a.to === hov);
        ctx!.strokeStyle = `rgba(159,232,255,${(lit ? 0.55 : 0.22 * a.width + 0.06).toFixed(3)})`;
        ctx!.beginPath();
        for (let k = 0; k <= 20; k++) {
          const p = bezier(a, (k / 20) * prog);
          project(p[0], p[1], p[2], dist, camY, f, cx, cy, tmp);
          if (k === 0) ctx!.moveTo(tmp.x, tmp.y); else ctx!.lineTo(tmp.x, tmp.y);
        }
        ctx!.stroke();
      }

      // connections growing parent → child
      const n = g.edges.length / 2;
      for (let e = 0; e < n; e++) {
        const prog = clamp01((t - g.edgeBirth[e]) / g.edgeDur[e]);
        if (prog <= 0) continue;
        const a = g.edges[e * 2], b = g.edges[e * 2 + 1];
        const ax = proj[a * 3], ay = proj[a * 3 + 1];
        const bx = ax + (proj[b * 3] - ax) * prog, by = ay + (proj[b * 3 + 1] - ay) * prog;
        const cl = g.cluster[b];
        const dim = hov > 0 && cl !== hov ? 0.4 : 1;
        const near = pointer.on * Math.max(0, 1 - Math.hypot(bx - pointer.x, by - pointer.y) / 110);
        ctx!.strokeStyle = colors[b];
        ctx!.globalAlpha = (prog < 1 ? 0.6 : 0.2 + near * 0.4) * dim;
        ctx!.beginPath(); ctx!.moveTo(ax, ay); ctx!.lineTo(bx, by); ctx!.stroke();
      }

      // pulses (with short comet trails)
      for (const p of pulses) {
        const e = p.e;
        if (t < g.edgeBirth[e] + g.edgeDur[e]) continue;
        const ph = (t * p.speed + p.off) % 1;
        const a = g.edges[e * 2], b = g.edges[e * 2 + 1];
        const dx = proj[b * 3] - proj[a * 3], dy = proj[b * 3 + 1] - proj[a * 3 + 1];
        ctx!.fillStyle = "rgb(230,250,255)";
        for (let k = 0; k < 3; k++) {
          const q = ph - k * 0.06;
          if (q < 0) break;
          ctx!.globalAlpha = Math.sin(q * Math.PI) * 0.9 * Math.pow(0.5, k);
          ctx!.beginPath(); ctx!.arc(proj[a * 3] + dx * q, proj[a * 3 + 1] + dy * q, 1.6 - k * 0.35, 0, Math.PI * 2); ctx!.fill();
        }
      }
      ctx!.globalAlpha = 1;

      // nodes
      const wt = t - wave.t;
      for (let i = 0; i < g.count; i++) {
        const age = t - g.birth[i];
        if (age <= 0) continue;
        const on = clamp01(age / 0.45);
        const flash = Math.exp(-age * 2.6);
        const x = proj[i * 3], y = proj[i * 3 + 1];
        const near = pointer.on * Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 90);
        const wd = Math.hypot(x - wave.x, y - wave.y);
        const wv = wt > 0 && wt < 4 ? wave.gain * Math.exp(-Math.pow((wd - wt * 260) / 40, 2)) * Math.exp(-wt * 0.6) : 0;
        const cl = g.cluster[i];
        const dim = hov > 0 && cl !== hov ? 0.4 : 1;
        const r = Math.min(i === 0 ? 5 : 3.2, Math.max(0.8, g.size[i] * proj[i * 3 + 2] * 0.03)) * (1 + flash * 1.2 + near + wv);
        const sz = Math.min(r * 5, 22);
        ctx!.globalAlpha = Math.min(1, (0.75 + flash + near + wv) * on * dim);
        ctx!.drawImage(sprites[i], x - sz / 2, y - sz / 2, sz, sz);
      }
      ctx!.globalAlpha = 1;
      ctx!.globalCompositeOperation = "source-over";

      // hubs → DOM labels
      const appear = smooth(TIMELINE.identity + 0.4, TIMELINE.live, t);
      NODES.forEach((_, i) => {
        const hub = g.hubs[i + 1];
        project(hub[0], hub[1], hub[2], dist, camY, f, cx, cy, hubScreen[i]);
        const el = labelRefs.current?.[i];
        if (el) {
          project(0, 0, 0, dist, camY, f, cx, cy, tmp2);
          const rPx = 2.4 * hubScreen[i].s, dx = hubScreen[i].x - tmp2.x, dy = hubScreen[i].y - tmp2.y, len = Math.hypot(dx, dy) || 1;
          let lx = hubScreen[i].x + (dx / len) * rPx, ly = hubScreen[i].y + (dy / len) * rPx * 0.8;
          if (fr.textEdge > 0 && lx / w < fr.textEdge + 0.05) { lx = hubScreen[i].x - (dx / len) * rPx * 0.55; ly = hubScreen[i].y - (dy / len) * rPx * 0.45; }
          // keep labels on screen
          lx = Math.min(w - 60, Math.max(60, lx)); ly = Math.min(h - 20, Math.max(20, ly));
          el.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translate(-50%, -50%)`;
          const clear = fr.textEdge > 0 ? smooth(fr.textEdge - 0.04, fr.textEdge + 0.04, hubScreen[i].x / w) : 1;
          el.style.opacity = (appear * clear).toFixed(2);
        }
      });
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      // ~30 fps is plenty for this drift and halves the work on phones
      if (now - last < 31) return;
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      if (live.current.paused || document.hidden) return;
      const prev = t;
      t += dt * (prev < SKIP_TO ? INTRO_SPEED : 1);
      if (holdRef.current && t > HOLD_AT && prev <= HOLD_AT) t = HOLD_AT;
      const skipped = skipRef.current && t < SKIP_TO;
      if (skipped) t = SKIP_TO;
      if (freezeAt != null) t = freezeAt;
      while (cueIdx < CUES.length && CUES[cueIdx].t <= t) {
        const c = CUES[cueIdx++];
        if (skipped || freezeAt != null) continue;
        live.current.onCue(c.name, c.i);
        if (c.name === "cluster" && c.i !== undefined) { const hs = hubScreen[c.i]; wave = { x: hs.x, y: hs.y, t, gain: 0.55, core: false }; }
        if (c.name === "beat" && c.i === 5) wave = { x: 0, y: 0, t, gain: 1, core: true };
      }
      if (t > TIMELINE.live) drift += dt * 0.03;
      const sw = 1 - smooth(TIMELINE.expand - 0.4, TIMELINE.live + 0.3, t);
      yaw = drift - sw * 0.95; pitch = sw * 0.3;
      if (t > TIMELINE.settled && t - wave.t > 7.5) wave = { x: 0, y: 0, t, gain: 0.5, core: true };
      pointer.on += ((pointer.x > -999 ? 1 : 0) - pointer.on) * Math.min(1, dt * 6);
      let s = 0;
      for (let i = 0; i < STAGES.length; i++) if (t >= STAGES[i]) s = i;
      if (s !== stage) { stage = s; live.current.onStage(s); }
      draw();
    };

    const local = (e: PointerEvent | MouseEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const nearestHub = (x: number, y: number) => {
      let best = -1, bd = 48;
      hubScreen.forEach((hpos, i) => { const d = Math.hypot(hpos.x - x, hpos.y - y); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = local(e); pointer.x = p.x; pointer.y = p.y;
      if (t < TIMELINE.identity) return;
      const i = nearestHub(p.x, p.y);
      const key = i >= 0 ? NODES[i].key : null;
      if (key !== live.current.hovered) live.current.onHover(key);
      canvas.style.cursor = i >= 0 ? "pointer" : "";
      if (!animated) draw();
    };
    const onLeave = () => { pointer.x = pointer.y = -9999; };
    const onClick = (e: MouseEvent) => {
      if (t < TIMELINE.identity) return;
      const p = local(e);
      const i = nearestHub(p.x, p.y);
      if (i >= 0) { live.current.onSelect(NODES[i]); return; }
      wave = { x: p.x, y: p.y, t, gain: 1, core: false };
      live.current.onPulse?.();
    };

    redraw.current = draw;
    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);
    // start after the browser has painted the page, so hydration isn't competing with the first frames
    if (animated) raf = requestAnimationFrame(() => { last = performance.now(); raf = requestAnimationFrame(loop); });
    else { live.current.onStage(STAGES.length - 1); draw(); }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
    };
  }, [g, pulses, dust, animated, startAt, freezeAt, skipRef, holdRef, scrollRef, labelRefs]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />;
}
