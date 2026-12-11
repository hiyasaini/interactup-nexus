"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, FastForward, MousePointer2, VolumeX } from "lucide-react";
import { NODES, type NexusNode } from "@/data/navigation";
import { detectRenderMode } from "./engine/renderMode";
import { CUES, INTRO_SPEED, SKIP_TO } from "./neural/graph";
import { NeuralCanvas2D } from "./neural/NeuralCanvas2D";
import { savedSoundPref, useSound } from "@/components/layout/SoundProvider";
import { ReactiveTitle } from "@/components/fx/ReactiveTitle";
import { Logo } from "@/components/navigation/Logo";

const NeuralScene = dynamic(() => import("./neural/NeuralScene"), { ssr: false, loading: () => <Seed /> });

/**
 * Intro lifecycle. Module state lives exactly as long as the loaded page:
 *  - a full page load / refresh (or opening "/" directly) → the opening plays;
 *  - client-side navigation back to Home → the finished network, no replay;
 *  - reduced motion → the finished network as a still image, no motion, no sound.
 * No storage flag is involved, so the opening can never get "stuck" off.
 */
let playedThisLoad = false;

/** The single glowing particle the story starts from — shown before any renderer is ready (never a blank screen). */
function Seed() {
  return (
    <div className="absolute inset-0 grid place-items-center" aria-hidden>
      <span className="relative block h-3 w-3">
        <span className="absolute -inset-6 rounded-full bg-[#9FE8FF]/15 blur-xl" />
        <span className="absolute inset-0 animate-pulse rounded-full bg-[#E6FBFF] shadow-[0_0_24px_6px_rgba(56,217,245,.55)]" />
      </span>
    </div>
  );
}

type Mode = "detecting" | "3d-high" | "3d-low" | "lite" | "static";

function detect(): Mode {
  if (typeof window === "undefined") return "static";
  let forced: string | null = null;
  try { forced = new URLSearchParams(window.location.search).get("render") ?? sessionStorage.getItem("nexus:render"); } catch {}
  if (forced !== "3d" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "static";
  const m = detectRenderMode();
  if (m === "2d") return "lite"; // no WebGL (or software GL): the lightweight 2D version of the same story
  if (forced !== "3d" && window.innerWidth < 768) return "lite";
  return m === "high" ? "3d-high" : "3d-low";
}

/** Story captions for scenes 1–3. */
const CAPTIONS = [
  "It starts with one person.",
  "Then one conversation becomes a connection.",
  "Connections become a network —",
  "— and everyone in it grows stronger.",
];

const SPLIT = { zone: 0.56, center: 0.72, textEdge: 0.44 };
const STACKED = { zone: 1, center: 0.5, textEdge: 0 };
const FINAL_BEAT = 9;
/** Each identity line's note (ascending pentatonic): 2 tagline · 3–4 headline · 6–8 Discover/Connect/Create. */
const LINE_NOTES: Record<number, number> = { 2: 5, 3: 6, 4: 7, 6: 8, 7: 9, 8: 10 };

export function NexusHero() {
  const router = useRouter();
  const { play, playNode, setPrefs, unlock } = useSound();
  const [mode, setMode] = useState<Mode>("detecting");
  const [cap, setCap] = useState(-1);
  const [beat, setBeat] = useState(0);
  const [done, setDone] = useState(false);
  const [fast, setFast] = useState(false); // reveal without choreography (skip / return / reduced motion)
  // sound during the opening: "on" playing · "waiting" browser needs a first tap/click/key · "off" muted by choice
  const [introSound, setIntroSound] = useState<"on" | "waiting" | "off">("off");
  const [atmo, setAtmo] = useState(false);
  const [startAt, setStartAt] = useState(0);
  const [freezeAt, setFreezeAt] = useState<number | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [inView, setInView] = useState(true);
  const [wide, setWide] = useState(true);
  const scrollRef = useRef(0);
  const skipRef = useRef(false);
  const holdRef = useRef(true);
  const soundRef = useRef(false);
  const doneRef = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);

  const fired = useRef(new Set<string>()); // every cue sounds at most once per page load
  const finish = useCallback((instant: boolean) => {
    doneRef.current = true;
    setCap(-1); setBeat(FINAL_BEAT); setDone(true); setAtmo(true);
    if (instant) setFast(true);
  }, []);

  useEffect(() => {
    const m = detect();
    let freeze: number | null = null;
    try { const f = new URLSearchParams(window.location.search).get("intro-at"); if (f !== null && !Number.isNaN(+f)) freeze = +f; } catch {}
    const returning = playedThisLoad && freeze === null;
    // Marked as played only when the visitor actually leaves Home (unmount after a real visit).
    // React Strict Mode (dev) mounts → unmounts → remounts instantly; marking on mount made the
    // second mount look like a "return" and skipped the opening entirely in `next dev`.
    const mountedAt = performance.now();
    let idleId: number | undefined;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

    const begin = async () => {
      setFreezeAt(freeze);
      if (freeze !== null) {
        // documentation frames: show exactly what the cue sheet would have revealed by that moment
        let b = 0, c = -1;
        for (const q of CUES) if (q.t <= freeze) { if (q.name === "beat") b = q.i ?? b; if (q.name === "cap") c = q.i ?? -1; }
        setBeat(b); setCap(c); setAtmo(freeze >= 3.9); if (freeze >= SKIP_TO) setDone(true);
      }
      if (m === "static" || returning || freeze !== null) {
        // reduced motion, or back on Home after browsing: the finished network straight away
        holdRef.current = false;
        if (returning) setStartAt(SKIP_TO);
        if (freeze === null) finish(true);
        setMode(m);
        return;
      }
      setMode(m);
      holdRef.current = false; // the opening always starts by itself — there is no choice screen
      // Sound is on by default, unless the visitor turned it off before (remembered, never overridden).
      const pref = savedSoundPref();
      if (pref?.fx === false) { soundRef.current = false; setIntroSound("off"); return; }
      const st = await unlock();
      if (st === "running") { soundRef.current = true; setIntroSound("on"); play("intro-bed"); return; }
      if (st === "unavailable") { soundRef.current = false; setIntroSound("off"); return; }
      // The browser blocks audio until the visitor interacts. The picture plays on; the very first
      // tap, click or key press anywhere starts the sound immediately, from that moment of the story.
      soundRef.current = false; setIntroSound("waiting");
      const onGesture = () => {
        removeGesture();
        void unlock().then((st2) => {
          if (st2 !== "running" || savedSoundPref()?.fx === false) return;
          soundRef.current = true; setIntroSound("on");
          if (!doneRef.current) play("intro-bed");
        });
      };
      const removeGesture = () => ["pointerdown", "keydown", "touchend"].forEach((ev) => window.removeEventListener(ev, onGesture, true));
      ["pointerdown", "keydown", "touchend"].forEach((ev) => window.addEventListener(ev, onGesture, { capture: true }));
      cleanupGesture = removeGesture;
    };
    let cleanupGesture = () => {};
    // Watchdog: whatever happens to the render clock (background tab, a very slow device), the opening
    // completes — it can never stay half-revealed.
    const watchdog = window.setTimeout(() => { if (!doneRef.current) { holdRef.current = false; finish(false); } }, (SKIP_TO / INTRO_SPEED + 6) * 1000);
    // WebGL mounts once the main thread is idle so text and navigation are interactive first
    if (m.startsWith("3d")) {
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(() => void begin(), { timeout: 900 });
      else idleId = window.setTimeout(() => void begin(), 250);
    } else void begin();

    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => setWide(mq.matches);
    onMq();
    mq.addEventListener("change", onMq);
    const onScroll = () => {
      const h = sectionRef.current?.offsetHeight ?? window.innerHeight;
      const pin = Math.max(1, h - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / pin));
      scrollRef.current = mq.matches ? p : 0;
      sectionRef.current?.style.setProperty("--hero-p", (mq.matches ? p : 0).toFixed(3));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.02 });
    if (sectionRef.current) io.observe(sectionRef.current);
    return () => {
      if (performance.now() - mountedAt > 400) playedThisLoad = true;
      cleanupGesture(); clearTimeout(watchdog);
      if (soundRef.current && !doneRef.current) play("intro-stop"); // leaving mid-opening: the bed fades out
      window.removeEventListener("scroll", onScroll); io.disconnect();
      mq.removeEventListener("change", onMq);
      if (idleId !== undefined) { if (w.cancelIdleCallback) w.cancelIdleCallback(idleId); else clearTimeout(idleId); }
    };
  }, [finish, unlock, play]);

  const skip = useCallback(() => {
    skipRef.current = true; holdRef.current = false;
    if (soundRef.current) play("intro-stop");
    finish(true);
  }, [finish, play]);

  // Escape or scrolling past the hero skips straight into the homepage
  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") skip(); };
    const onScroll = () => { if (window.scrollY > 60) skip(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("scroll", onScroll); };
  }, [done, skip]);

  // The small sound control shown while the opening plays (the header control works too)
  const toggleIntroSound = async () => {
    if (introSound === "on") {
      setPrefs({ fx: false }); soundRef.current = false; setIntroSound("off"); // remembered
      return;
    }
    setPrefs({ fx: true });
    const st = await unlock(); // inside the click, so the browser allows it
    if (st === "running") { soundRef.current = true; setIntroSound("on"); if (!doneRef.current) play("intro-bed"); }
  };

  // Every cue comes from the render clock: words, captions and sound stay in sync with the picture
  const onCue = useCallback((name: string, i?: number) => {
    const key = `${name}:${i ?? ""}`;
    if (fired.current.has(key)) return; // never twice (remounts, clock corrections)
    fired.current.add(key);
    const sound = soundRef.current;
    switch (name) {
      case "bed": if (sound) play("intro-bed"); break;
      case "pulse": if (sound) play("intro-pulse"); break;
      case "sparkle": if (sound) play("intro-sparkle"); break;
      case "connect": if (sound) play("intro-connect"); break;
      case "swell": setAtmo(true); if (sound) play("intro-swell"); break;
      case "cluster": if (sound && i !== undefined) play("intro-cluster", { note: i, pan: Math.cos((i / 6) * Math.PI * 2 + 0.35) * 0.6 }); break;
      case "cap":
        setCap(i ?? -1);
        if (sound && i !== undefined && i >= 0) {
          play("intro-caption", { note: [3, 4, 5, 6][i] ?? 5 }); // every caption line has its own note…
          play("intro-voice", { note: i });                       // …and is read aloud in a soft voice
        }
        break;
      case "beat":
        setBeat(i ?? 0);
        if (!sound || i === undefined) break;
        if (i === 1) { play("intro-identity"); play("intro-line", { note: 3 }); }   // INTERACTUP
        else if (i === 5) play("intro-reveal");                                     // ALONE.
        else if (i === FINAL_BEAT) play("intro-settle");                            // the homepage arrives
        else play("intro-line", { note: LINE_NOTES[i] ?? 5, pan: i >= 6 ? (i - 7) * 0.35 : 0 });
        break;
      case "done": doneRef.current = true; setDone(true); break;
    }
  }, [play]);

  const onStage = useCallback(() => {}, []);
  const onHover = useCallback((k: string | null) => { setHovered(k); if (k) playNode(NODES.findIndex((n) => n.key === k)); }, [playNode]);
  const onSelect = useCallback((n: NexusNode) => { play("press", { note: 3 + NODES.indexOf(n) }); router.push(n.href); }, [play, router]);
  const onPulse = useCallback(() => play("synapse"), [play]);
  const active = NODES.find((n) => n.key === hovered);

  const shown = (b: number) => beat >= b;
  const reveal = (b: number, extra = "", kind: "rise" | "wipe" | "track" = "rise") => {
    const on = shown(b);
    const motion = fast ? "duration-300" : kind === "track" ? "duration-[1400ms]" : "duration-[900ms]";
    const hidden = kind === "wipe" ? "[clip-path:inset(0_100%_0_0)] opacity-0" : kind === "track" ? "opacity-0 tracking-[0.9em] blur-[2px]" : "translate-y-6 opacity-0";
    const visible = kind === "wipe" ? "[clip-path:inset(0_0_0_0)] opacity-100" : kind === "track" ? "opacity-100" : "translate-y-0 opacity-100";
    return `${extra} transition-all ease-[cubic-bezier(.16,1,.3,1)] ${motion} ${on ? visible : `pointer-events-none ${hidden}`}`;
  };
  const line = (b: number) => `block transition-all ease-[cubic-bezier(.16,1,.3,1)] ${fast ? "duration-300" : "duration-[900ms]"} ${shown(b) ? "translate-y-0 opacity-100 [clip-path:inset(-25%_-5%_-25%_-5%)]" : "translate-y-[0.35em] opacity-0 [clip-path:inset(0_0_100%_0)]"}`;
  const intro = !done && mode !== "detecting" && mode !== "static";
  const frame = wide ? SPLIT : STACKED;
  const shared = { hovered, onHover, onSelect, onStage, onCue, holdRef, onPulse, scrollRef, skipRef, startAt, freezeAt, paused: !inView, labelRefs, frame };

  return (
    <section ref={sectionRef} data-stage={done ? 6 : 0} data-intro={done ? "done" : "playing"} data-intro-sound={introSound} className="relative isolate lg:h-[170svh]" aria-label="NEXUS — the living network">
      <div className="relative overflow-hidden bg-void lg:sticky lg:top-0 lg:h-[100svh] lg:min-h-[680px]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_72%_50%,#12305C_0%,#0B1226_45%,#080B18_80%)] transition-opacity duration-[2500ms] max-lg:bg-[radial-gradient(ellipse_90%_55%_at_50%_30%,#12305C_0%,#0B1226_50%,#080B18_85%)]" style={{ opacity: atmo || mode === "static" ? 1 : 0 }} />

        {/* NETWORK ZONE */}
        <div className="relative h-[60svh] min-h-[400px] lg:absolute lg:inset-0 lg:h-auto">
          {mode === "detecting" && <Seed />}
          {(mode === "3d-high" || mode === "3d-low") && <NeuralScene quality={mode === "3d-high" ? "high" : "low"} {...shared} />}
          {(mode === "lite" || mode === "static") && <NeuralCanvas2D animated={mode === "lite"} {...shared} />}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {NODES.map((n, i) => (
              <div key={n.key} ref={(el) => { labelRefs.current[i] = el; }} className="absolute left-0 top-0 flex flex-col items-center opacity-0 will-change-transform">
                <div className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 font-display text-xs font-semibold tracking-[0.24em] backdrop-blur-sm transition-all duration-300 ${hovered === n.key ? "scale-110 border-star/40 bg-void/85 text-star" : "border-white/10 bg-void/60 text-star"}`}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: n.color, boxShadow: `0 0 10px ${n.color}` }} />
                  {n.label}
                </div>
                {hovered === n.key && <div className="mt-2 w-56 rounded-lg bg-void/80 px-3 py-2 text-center text-xs leading-snug text-star/90 backdrop-blur-sm">{n.tagline}</div>}
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-void to-transparent lg:hidden" />
        </div>

        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[52%] bg-[linear-gradient(90deg,#080B18_0%,rgba(8,11,24,.92)_55%,rgba(8,11,24,0)_100%)] transition-opacity duration-1000 lg:block" style={{ opacity: beat >= 1 ? 1 : 0 }} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-40 bg-gradient-to-t from-void to-transparent lg:block" />

        {/* Captions for scenes 1–3 */}
        <div className={`pointer-events-none absolute inset-x-0 z-10 text-center transition-opacity duration-700 max-lg:top-[calc(60svh-4.5rem)] lg:bottom-[13%] ${intro ? "opacity-100" : "opacity-0"}`} aria-hidden>
          <div className="relative h-16">
            {CAPTIONS.map((c, i) => {
              const visible = intro && cap === i;
              return (
                <p key={i} className="absolute inset-x-0 px-6 font-display text-[clamp(1.15rem,2.2vw,2rem)] font-medium tracking-[-0.01em] text-star/90 transition-[opacity,transform] duration-700" style={{ opacity: visible ? 1 : 0, transform: `translateY(${visible ? 0 : 10}px)` }}>
                  {c}
                </p>
              );
            })}
          </div>
        </div>

        {/* SCENE 4 — identity, revealed beat by beat */}
        <div className="shell pointer-events-none relative z-10 grid lg:h-full lg:grid-cols-[minmax(0,44fr)_minmax(0,56fr)] lg:items-center">
          <div className={`pb-14 pt-2 lg:pb-0 lg:pt-16 ${beat >= FINAL_BEAT ? "pointer-events-auto" : ""}`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className={reveal(1, "inline-flex", "track")}>
                <Logo className="[&>span]:text-lg [&>span]:tracking-[0.3em] [&_svg]:h-9 [&_svg]:w-9" />
              </span>
              <span className={reveal(2, "font-mono text-[11px] uppercase tracking-[0.24em] text-slate", "wipe")}>NEXUS — The living network</span>
            </div>
            <ReactiveTitle
              className="mt-6 font-display text-[clamp(2.6rem,min(5.6vw,9.2vh),7rem)] font-semibold leading-[0.95] tracking-[-0.035em] [@media(max-height:820px)]:mt-4"
              lines={[
                { text: "THE FUTURE", className: line(3) },
                { text: "IS NOT BUILT", className: line(4) },
                { text: "ALONE.", gradient: ["#38D9F5", "#895BFF"], className: `${line(5)} ${shown(5) && !fast ? "[animation:alone-glow_2.2s_ease-out_1]" : ""}` },
              ]}
            />
            <p className="mt-6 flex flex-wrap gap-x-3 font-display text-[clamp(1.1rem,1.5vw,1.6rem)] font-medium">
              <span className={reveal(6, "text-cyan")}>Discover people.</span>
              <span className={reveal(7, "text-[#B48CFF]")}>Connect ideas.</span>
              <span className={reveal(8, "text-solar")}>Create impact.</span>
            </p>
            <p className={reveal(9, "mt-4 max-w-[34rem] text-[clamp(0.95rem,1vw,1.1rem)] leading-relaxed text-star/75")}>
              Every person is a node. Every interaction creates a connection. Every connection creates an opportunity — a free student community for speaking, wellness, learning and building.
            </p>
            <div className={reveal(9, "mt-8 flex flex-wrap gap-3 [@media(max-height:820px)]:mt-5")}>
              <Link href="/explore" className="btn btn-primary" tabIndex={beat >= FINAL_BEAT ? undefined : -1}>EXPLORE THE NETWORK <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              <Link href="/about" className="btn btn-ghost" tabIndex={beat >= FINAL_BEAT ? undefined : -1}>DISCOVER INTERACTUP</Link>
            </div>

            <nav aria-label="Network nodes" className={reveal(9, "mt-10 lg:mt-12 [@media(max-height:820px)]:lg:mt-6")}>
              <p className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-slate">
                <MousePointer2 className="h-3.5 w-3.5" aria-hidden /> {mode.startsWith("3d") ? "Drag to turn · click the network to send a pulse" : "Tap a cluster · tap the network to send a pulse"}
              </p>
              <ul className="flex flex-wrap gap-2">
                {NODES.map((n) => (
                  <li key={n.key}>
                    <Link
                      href={n.href}
                      tabIndex={beat >= FINAL_BEAT ? undefined : -1}
                      onMouseEnter={() => onHover(n.key)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => onHover(n.key)}
                      onBlur={() => setHovered(null)}
                      className={`flex items-center gap-2 rounded-full border px-3.5 py-2 font-display text-xs font-semibold tracking-[0.18em] transition-colors ${hovered === n.key ? "border-star bg-star text-void" : "border-line bg-void/50 text-star/85 hover:border-star/40"}`}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: n.color }} aria-hidden />
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 min-h-[1.5rem] text-sm text-slate" aria-live="polite">{active ? active.tagline : " "}</p>
            </nav>
          </div>
        </div>

        {intro && (
          <button
            type="button"
            onClick={toggleIntroSound}
            data-sound="off"
            aria-pressed={introSound === "on"}
            aria-label={introSound === "on" ? "Sound on — mute the opening" : introSound === "waiting" ? "Tap anywhere for sound — or press here to turn it on" : "Sound off — turn it on"}
            className="absolute bottom-6 left-6 z-30 flex items-center gap-2.5 rounded-full border border-line bg-void/70 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-star/80 backdrop-blur transition-colors hover:border-star/50 hover:text-star max-lg:bottom-auto max-lg:top-[calc(60svh-3.25rem)] sm:left-8 lg:left-[max(2rem,4.2vw)]"
          >
            {introSound === "on" ? (
              <span className="flex h-3 items-end gap-[2px]" aria-hidden>{[0, 1, 2, 3].map((k) => <span key={k} className="w-[2px] rounded-full bg-cyan [animation:eq_1s_ease-in-out_infinite]" style={{ height: "100%", animationDelay: `${k * 0.15}s` }} />)}</span>
            ) : <VolumeX className="h-3.5 w-3.5" aria-hidden />}
            {introSound === "on" ? "Sound on" : introSound === "waiting" ? "Tap anywhere for sound" : "Sound off"}
          </button>
        )}

        {intro && (
          <button type="button" onClick={skip} className="absolute bottom-6 right-6 z-30 flex items-center gap-2 rounded-full border border-line bg-void/70 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-star/80 backdrop-blur transition-colors hover:border-star/50 hover:text-star max-lg:bottom-auto max-lg:top-[calc(60svh-3.25rem)]">
            Skip intro <FastForward className="h-3.5 w-3.5" aria-hidden />
          </button>
        )}

        <div className={reveal(9, "shell pointer-events-none absolute inset-x-0 bottom-5 z-10 hidden items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-slate lg:flex [@media(max-height:860px)]:!hidden")}>
          <span className="flex items-center gap-2" aria-label="Network status: six clusters, nine initiatives, nine application pathways">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-cyan" /></span>
            Network status · 6 clusters · 9 initiatives · 9 pathways
          </span>
          <a href="#pulse" className="pointer-events-auto flex items-center gap-2 hover:text-star">Scroll to zoom out <ArrowDown className="h-3.5 w-3.5 animate-bounce" aria-hidden /></a>
        </div>
      </div>
    </section>
  );
}
