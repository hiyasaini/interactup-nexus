"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

/**
 * NEXUS sound engine — every sound is synthesised live with the Web Audio API.
 *
 * Theme: a cosmic network. Tones come from one musical scale (A minor pentatonic) so any
 * combination of clicks sounds harmonious, and everything runs through a shared "space"
 * reverb so interface sounds feel like signals echoing through the network.
 *
 * Interface sounds are ON by default (the ambient soundtrack is off). Browsers may block audio until
 * the visitor's first tap, click or key press; nothing is queued while blocked, so no sound ever
 * "pretends" to play. Muting from the header is remembered and never overridden.
 */

export type Cue =
  | "tap" | "press" | "synapse" | "toggle-on" | "toggle-off" | "select" | "launch"
  | "nav" | "hover" | "open" | "close" | "success" | "error" | "unlock"
  | "record-start" | "record-stop" | "tick" | "slide"
  /** Impact Museum scroll journey */
  | "museum-frame" | "museum-chapter" | "museum-milestone"
  /** homepage opening */
  | "intro-bed" | "intro-stop" | "intro-pulse" | "intro-sparkle" | "intro-connect" | "intro-swell" | "intro-cluster" | "intro-identity" | "intro-reveal" | "intro-line" | "intro-caption" | "intro-settle" | "intro-voice"
  /** legacy names used by older components; mapped below */
  | "click";

interface Prefs { fx: boolean; ambient: boolean; volume: number }
interface SoundApi {
  prefs: Prefs;
  enabled: boolean;
  setPrefs: (p: Partial<Prefs>) => void;
  toggle: () => void;
  play: (cue: Cue, opts?: { note?: number; pan?: number }) => void;
  playNode: (index: number) => void;
  /** Whether the browser is actually letting us play audio right now. */
  audio: AudioState;
  /** Try to start audio (call from a click for a guaranteed answer). Resolves to the real state. */
  unlock: () => Promise<AudioState>;
}
/** The visitor's saved sound preference, readable before the provider has restored it. */
export function savedSoundPref(): { fx?: boolean } | null {
  try { return JSON.parse(localStorage.getItem("nexus:sound:v2") ?? "null"); } catch { return null; }
}
export type AudioState = "unknown" | "running" | "blocked" | "unavailable";

// Sound is ENABLED by default. Browsers may still block audio until the visitor interacts —
// the opening then offers "Enter with sound" / "Enter silently", and we never pretend to play.
// An explicit "off" is remembered and respected.
const DEFAULT: Prefs = { fx: true, ambient: false, volume: 0.7 };
const KEY = "nexus:sound:v2";
const Ctx = createContext<SoundApi>({ prefs: DEFAULT, enabled: true, setPrefs: () => {}, toggle: () => {}, play: () => {}, playNode: () => {}, audio: "unknown", unlock: async () => "unavailable" });
export const useSound = () => useContext(Ctx);

// A minor pentatonic across three octaves
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
export const noteFor = (seed: string) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return 3 + (h % 6); // middle register indices
};

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  dry: GainNode;
  wet: GainNode;
  noise: AudioBuffer;
}

function buildEngine(): Engine | null {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  let ctx: AudioContext;
  try { ctx = new AC(); } catch { return null; } // audio unavailable: the site stays silent, nothing breaks
  const master = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);

  // "Space" reverb: generated stereo impulse with exponential decay
  const len = Math.floor(ctx.sampleRate * 2.4);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  const verb = ctx.createConvolver(); verb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.32;
  const dry = ctx.createGain(); dry.gain.value = 1;
  dry.connect(master); wet.connect(verb).connect(master);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  return { ctx, master, dry, wet, noise };
}

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT);
  const prefsRef = useRef(prefs);
  const eng = useRef<Engine | null>(null);
  const ambient = useRef<{ stop: () => void } | null>(null);
  const lastHover = useRef(0);
  const lastSlide = useRef(0);
  const lastFrame = useRef(0);
  const gestured = useRef(false);
  const introBed = useRef<{ stop: (fade?: number) => void } | null>(null);
  /** The opening's four narrated captions (pre-rendered soft voice, public/audio/intro-voice-N.mp3). */
  const narration = useRef<{ ctx: AudioContext; bufs: Promise<(AudioBuffer | null)[]> } | null>(null);
  const speaking = useRef<AudioBufferSourceNode | null>(null);
  const [audio, setAudio] = useState<AudioState>("unknown");

  // restore preferences (they only take effect after a user gesture)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved preference after hydration
      if (saved) setPrefsState({ ...DEFAULT, ...saved });
    } catch {}
  }, []);
  useEffect(() => { prefsRef.current = prefs; }, [prefs]);

  const engine = useCallback(() => {
    if (!eng.current) eng.current = buildEngine();
    const e = eng.current;
    if (e && e.ctx.state === "suspended") void e.ctx.resume();
    if (e) e.master.gain.setTargetAtTime(prefsRef.current.volume * 0.9, e.ctx.currentTime, 0.02);
    return e;
  }, []);

  /** One enveloped oscillator voice routed to dry + reverb. */
  const voice = useCallback((freq: number, dur: number, opts: { gain?: number; type?: OscillatorType; delay?: number; glide?: number; wet?: number; pan?: number; attack?: number } = {}) => {
    const e = engine(); if (!e) return;
    const { gain = 0.05, type = "sine", delay = 0, glide, wet = 0.5, pan = 0, attack = 0.006 } = opts;
    const t = e.ctx.currentTime + delay;
    const o = e.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur * 0.8);
    const g = e.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = e.ctx.createStereoPanner(); p.pan.value = pan;
    const w = e.ctx.createGain(); w.gain.value = wet;
    o.connect(g).connect(p);
    p.connect(e.dry); p.connect(w).connect(e.wet);
    o.start(t); o.stop(t + dur + 0.05);
  }, [engine]);

  /** Load the narration once per audio context (about 64 KB in all), as soon as the engine exists. */
  const loadNarration = useCallback((e: Engine) => {
    if (narration.current?.ctx === e.ctx) return narration.current.bufs;
    const bufs = Promise.all([0, 1, 2, 3].map((i) =>
      fetch(`/audio/intro-voice-${i}.mp3`).then((r) => r.arrayBuffer()).then((b) => e.ctx.decodeAudioData(b)).catch(() => null),
    ));
    narration.current = { ctx: e.ctx, bufs };
    return bufs;
  }, []);

  /** Speak caption i in the soft narration voice. A line that can't start on time is skipped, never played late. */
  const narrate = useCallback((i: number) => {
    const e = engine(); if (!e) return;
    const asked = performance.now();
    void loadNarration(e).then((bufs) => {
      const buf = bufs[i];
      if (!buf || performance.now() - asked > 700 || !prefsRef.current.fx) return;
      speaking.current?.stop();
      const src = e.ctx.createBufferSource(); src.buffer = buf;
      const g = e.ctx.createGain(); g.gain.value = 0.9;
      const w = e.ctx.createGain(); w.gain.value = 0.12; // a touch of the same "space" as the music
      src.connect(g); g.connect(e.dry); g.connect(w).connect(e.wet);
      src.start(e.ctx.currentTime + 0.12);
      src.onended = () => { if (speaking.current === src) speaking.current = null; };
      speaking.current = src;
    });
  }, [engine, loadNarration]);

  /** Filtered noise sweep — the "signal travelling through the network" whoosh. */
  const sweep = useCallback((from: number, to: number, dur: number, gain = 0.05, delay = 0) => {
    const e = engine(); if (!e) return;
    const t = e.ctx.currentTime + delay;
    const s = e.ctx.createBufferSource(); s.buffer = e.noise;
    const f = e.ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 6;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = e.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const w = e.ctx.createGain(); w.gain.value = 0.6;
    s.connect(f).connect(g); g.connect(e.dry); g.connect(w).connect(e.wet);
    s.start(t); s.stop(t + dur + 0.05);
  }, [engine]);

  const play = useCallback((cue: Cue, o: { note?: number; pan?: number } = {}) => {
    (window as unknown as { __nexusCues?: { cue: Cue; o: typeof o }[] }).__nexusCues?.push({ cue, o }); // capture mode only
    if (!prefsRef.current.fx) return;
    const n = SCALE[Math.max(0, Math.min(SCALE.length - 1, o.note ?? 5))];
    const pan = o.pan ?? 0;
    switch (cue) {
      case "click": case "tap": // soft glass ping
        voice(n * 2, 0.22, { gain: 0.035, pan, wet: 0.45 });
        voice(n * 4.01, 0.12, { gain: 0.012, pan, wet: 0.6 });
        break;
      case "press": // warm solar chime with a soft low pulse (primary buttons)
        voice(n, 0.7, { gain: 0.05, type: "triangle", pan, wet: 0.6 });
        voice(n * 1.5, 0.6, { gain: 0.03, pan, delay: 0.02, wet: 0.7 });
        voice(n * 3.003, 0.4, { gain: 0.012, pan, delay: 0.02, wet: 0.9 });
        voice(82, 0.12, { gain: 0.05, pan, wet: 0 });
        break;
      case "synapse": // cyan buttons: electric upward spark
        voice(n * 1.5, 0.18, { gain: 0.035, glide: n * 3, pan, wet: 0.4 });
        voice(n * 3, 0.35, { gain: 0.02, delay: 0.07, pan, wet: 0.8 });
        break;
      case "toggle-on":
        voice(n * 2, 0.18, { gain: 0.032, pan }); voice(n * 3, 0.3, { gain: 0.026, delay: 0.06, pan, wet: 0.7 });
        break;
      case "toggle-off":
        voice(n * 3, 0.15, { gain: 0.026, pan }); voice(n * 2, 0.25, { gain: 0.022, delay: 0.05, pan, wet: 0.6 });
        break;
      case "select":
        voice(n * 2, 0.25, { gain: 0.03, type: "triangle", pan, wet: 0.55 });
        break;
      case "launch": // external link: signal leaving the network
        sweep(500, 3800, 0.45, 0.03); voice(n * 2, 0.5, { gain: 0.025, glide: n * 4, wet: 0.8 });
        break;
      case "nav": // route change: travelling through the network
        sweep(300, 2600, 0.55, 0.035);
        voice(SCALE[3], 0.8, { gain: 0.02, type: "triangle", delay: 0.12, wet: 0.9 });
        voice(SCALE[7], 0.7, { gain: 0.015, delay: 0.2, wet: 0.95 });
        break;
      case "hover": {
        const now = performance.now();
        if (now - lastHover.current < 70) return;
        lastHover.current = now;
        voice(n * 4, 0.07, { gain: 0.006, pan, wet: 0.7 });
        break;
      }
      case "open":
        sweep(700, 2200, 0.35, 0.025); voice(SCALE[5], 0.5, { gain: 0.025, delay: 0.05, wet: 0.8 }); voice(SCALE[8], 0.5, { gain: 0.018, delay: 0.1, wet: 0.9 });
        break;
      case "close":
        sweep(2200, 600, 0.3, 0.02); voice(SCALE[6], 0.35, { gain: 0.02, glide: SCALE[3], wet: 0.7 });
        break;
      case "success":
        [5, 7, 8, 10].forEach((i, k) => voice(SCALE[i], 0.6, { gain: 0.03, type: "triangle", delay: k * 0.08, wet: 0.75 }));
        break;
      case "unlock":
        [3, 5, 7, 8, 10, 11].forEach((i, k) => voice(SCALE[i], 0.9, { gain: 0.032, type: "triangle", delay: k * 0.07, wet: 0.8 }));
        sweep(400, 5000, 0.9, 0.02, 0.1);
        break;
      case "error":
        voice(SCALE[3], 0.35, { gain: 0.035, type: "triangle", wet: 0.4 }); voice(SCALE[1], 0.5, { gain: 0.03, type: "triangle", delay: 0.12, wet: 0.5 });
        break;
      case "record-start":
        voice(SCALE[5], 0.15, { gain: 0.04 }); voice(SCALE[8], 0.4, { gain: 0.035, delay: 0.12, wet: 0.7 });
        break;
      case "record-stop":
        voice(SCALE[8], 0.15, { gain: 0.035 }); voice(SCALE[5], 0.45, { gain: 0.035, delay: 0.12, wet: 0.7 });
        break;
      case "tick":
        voice(SCALE[10], 0.05, { gain: 0.02, wet: 0.3 });
        break;
      case "intro-bed": { // an evolving low bed for the opening: detuned sub drone, filter slowly opening
        const e = engine(); if (e) void loadNarration(e); // the narration is fetched while the first scene plays
        if (!e || introBed.current) break;
        const t0 = e.ctx.currentTime;
        const out = e.ctx.createGain(); out.gain.setValueAtTime(0.0001, t0); out.gain.exponentialRampToValueAtTime(0.16, t0 + 2.5);
        const lp = e.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 3;
        lp.frequency.setValueAtTime(140, t0); lp.frequency.exponentialRampToValueAtTime(900, t0 + 9);
        lp.connect(out); out.connect(e.dry); out.connect(e.wet);
        const oscs = [[55, "sine", 0.5], [55.4, "sawtooth", 0.06], [82.41, "triangle", 0.12], [110.2, "sine", 0.08]].map(([f, type, g]) => {
          const o = e.ctx.createOscillator(); o.type = type as OscillatorType; o.frequency.value = f as number;
          const gg = e.ctx.createGain(); gg.gain.value = g as number; o.connect(gg).connect(lp); o.start(t0); return o;
        });
        introBed.current = { stop: (fade = 2.5) => {
          const t = e.ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0.0001, t, fade / 4);
          setTimeout(() => oscs.forEach((o) => { try { o.stop(); } catch {} }), fade * 1000 + 300);
        } };
        break;
      }
      case "intro-stop":
        introBed.current?.stop(); introBed.current = null;
        try { speaking.current?.stop(); } catch {} speaking.current = null;
        break;
      case "intro-sparkle": // particles appearing: delicate high glints
        [10, 11, 9].forEach((k, j) => voice(SCALE[k] * 2, 0.9, { gain: 0.007, delay: j * 0.09, pan: (j - 1) * 0.5, wet: 1, attack: 0.01 }));
        break;
      case "intro-cluster": { // each cluster: its own soft tonal accent, panned to where it appears
        const f = SCALE[[3, 5, 6, 7, 8, 10][(o.note ?? 0) % 6]];
        voice(f, 2.2, { gain: 0.022, type: "triangle", pan, wet: 0.9, attack: 0.04 });
        voice(f * 2.005, 1.6, { gain: 0.008, pan, delay: 0.05, wet: 1, attack: 0.08 });
        break;
      }
      case "intro-identity": // the name: a soft rising shimmer
        sweep(900, 5200, 1.4, 0.012);
        [7, 9, 11].forEach((k, j) => voice(SCALE[k], 1.8, { gain: 0.012, delay: 0.1 + j * 0.12, wet: 1, attack: 0.2 }));
        break;
      case "intro-pulse": // the first heartbeat: a soft low thump with a glint
        voice(55, 0.5, { gain: 0.07, wet: 0.2, attack: 0.004 });
        voice(SCALE[10] * 2, 1.4, { gain: 0.01, wet: 1, delay: 0.05, attack: 0.02 });
        break;
      case "intro-connect": // delicate connection tones, a rising pair
        voice(SCALE[5], 1.2, { gain: 0.022, type: "triangle", wet: 0.85, pan: -0.3 });
        voice(SCALE[8], 1.4, { gain: 0.018, type: "triangle", delay: 0.18, wet: 0.9, pan: 0.3 });
        break;
      case "intro-swell": // the network expanding: a slow, quiet swell
        sweep(180, 1400, 2.2, 0.018, 0.15);
        [3, 7, 10].forEach((i, k) => voice(SCALE[i], 2.4, { gain: 0.014, delay: k * 0.22, wet: 1, attack: 0.6 }));
        break;
      case "intro-reveal": // the resolution: sub swell + open chord + a high air shimmer, then the bed bows out
        voice(41.2, 2.8, { gain: 0.07, wet: 0.4, attack: 0.03 });
        voice(82.41, 2.4, { gain: 0.04, wet: 0.6, attack: 0.02 });
        [0, 3, 5, 8].forEach((i, k) => voice(SCALE[i] , 3.4, { gain: 0.02, type: "triangle", delay: 0.04 + k * 0.05, wet: 0.95, attack: 0.04 }));
        [8, 10].forEach((i, k) => voice(SCALE[i] * 2, 2.6, { gain: 0.006, delay: 0.3 + k * 0.15, wet: 1, attack: 0.3 }));
        break;
      case "intro-caption": // each story caption: a soft felt-mallet note under the narration
        voice(n, 1.8, { gain: 0.032, type: "triangle", wet: 0.75, attack: 0.012, pan });
        voice(n * 2, 1.1, { gain: 0.008, delay: 0.01, wet: 0.9, attack: 0.012, pan });
        voice(n / 2, 1.4, { gain: 0.012, wet: 0.5, attack: 0.02, pan });
        break;
      case "intro-voice": // the caption, read aloud in a soft voice
        narrate(o.note ?? 0);
        break;
      case "intro-line": // each identity line: a warm bell — fundamental, a soft inharmonic partial, a low body
        voice(n, 2.4, { gain: 0.05, wet: 0.85, attack: 0.006, pan });
        voice(n * 2.76, 1.2, { gain: 0.009, wet: 1, attack: 0.004, pan });
        voice(n / 2, 1.8, { gain: 0.02, type: "triangle", wet: 0.6, attack: 0.01, pan });
        break;
      case "intro-settle": // the homepage arrives: a low warm resolution, and the bed bows out
        voice(SCALE[0], 2.6, { gain: 0.035, type: "triangle", wet: 0.8, attack: 0.05 });
        voice(SCALE[3], 2.8, { gain: 0.03, type: "triangle", delay: 0.12, wet: 0.9, attack: 0.08 });
        voice(SCALE[7], 3, { gain: 0.012, delay: 0.25, wet: 1, attack: 0.3 });
        introBed.current?.stop(3.5); introBed.current = null;
        break;
      case "museum-frame": { // a photograph drifts forward: a soft air pass and a glass note that climbs with the journey
        const now = performance.now();
        if (now - lastFrame.current < 110) return; // fast scrolling never turns into a rattle
        lastFrame.current = now;
        sweep(420, 1600, 0.42, 0.016);
        voice(n * 2, 0.55, { gain: 0.022, type: "triangle", pan, wet: 0.75, delay: 0.04 });
        voice(n * 4.01, 0.3, { gain: 0.006, pan, wet: 0.9, delay: 0.06 });
        break;
      }
      case "museum-chapter": // a new chapter: a warm open fifth with a low body
        voice(n, 1.4, { gain: 0.03, type: "triangle", pan, wet: 0.85 });
        voice(n * 1.5, 1.2, { gain: 0.02, delay: 0.08, pan, wet: 0.9 });
        voice(n / 2, 0.5, { gain: 0.03, wet: 0.2 });
        break;
      case "museum-milestone": // the milestone: a slow rising swell and an open chord
        sweep(200, 2400, 1.4, 0.022);
        voice(SCALE[3], 1.8, { gain: 0.026, type: "triangle", wet: 0.9, delay: 0.1 });
        voice(SCALE[5], 1.7, { gain: 0.02, wet: 0.95, delay: 0.22 });
        voice(SCALE[8], 1.6, { gain: 0.015, wet: 0.95, delay: 0.34 });
        break;
      case "slide": {
        const now = performance.now();
        if (now - lastSlide.current < 45) return;
        lastSlide.current = now;
        voice(n * 2, 0.09, { gain: 0.018, pan, wet: 0.4 });
        break;
      }
    }
  }, [voice, sweep, engine, narrate, loadNarration]);

  // Sound capture for producing the walkthrough video's soundtrack. Off unless this browser session sets
  // sessionStorage "nexus:sound-capture" = "1": then every cue is logged and the engine can be replayed offline.
  useEffect(() => {
    let on = false;
    try { on = sessionStorage.getItem("nexus:sound-capture") === "1"; } catch {}
    if (!on) return;
    const w = window as unknown as { __nexusCues?: { cue: Cue; o: { note?: number; pan?: number } }[]; __nexusPlay?: typeof play };
    w.__nexusCues = w.__nexusCues ?? [];
    w.__nexusPlay = play;
  }, [play]);

  const playNode = useCallback((i: number) => {
    if (!prefsRef.current.fx) return;
    const f = SCALE[[3, 5, 6, 7, 8, 10][i % 6]];
    voice(f, 1.1, { gain: 0.03, type: "triangle", wet: 0.85 });
    voice(f * 2.005, 0.8, { gain: 0.012, delay: 0.03, wet: 0.95 });
  }, [voice]);

  /* ---------------- Ambient soundscape: drone + distant "star" pings ---------------- */
  const startAmbient = useCallback(() => {
    const e = engine();
    if (!e || ambient.current) return;
    const out = e.ctx.createGain();
    out.gain.setValueAtTime(0.0001, e.ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(0.22, e.ctx.currentTime + 4);
    const lp = e.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
    lp.connect(out); out.connect(e.dry); out.connect(e.wet);
    const oscs = [55, 82.41, 110, 164.81].map((f, i) => {
      const o = e.ctx.createOscillator(); o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = f;
      const g = e.ctx.createGain(); g.gain.value = [0.06, 0.03, 0.04, 0.015][i];
      const lfo = e.ctx.createOscillator(); lfo.frequency.value = 0.05 + i * 0.03;
      const lg = e.ctx.createGain(); lg.gain.value = 0.02;
      lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(lp); o.start(); lfo.start();
      return [o, lfo];
    });
    let timer = 0;
    const ping = () => {
      voice(SCALE[5 + Math.floor(Math.random() * 7)] * (Math.random() < 0.3 ? 2 : 1), 2.2, { gain: 0.008, pan: Math.random() * 1.6 - 0.8, wet: 1, attack: 0.4 });
      timer = window.setTimeout(ping, 2500 + Math.random() * 4500);
    };
    timer = window.setTimeout(ping, 2000);
    ambient.current = {
      stop: () => {
        clearTimeout(timer);
        out.gain.setTargetAtTime(0.0001, e.ctx.currentTime, 0.4);
        setTimeout(() => oscs.flat().forEach((o) => { try { o.stop(); } catch {} }), 1800);
      },
    };
  }, [engine, voice]);
  const stopAmbient = useCallback(() => { ambient.current?.stop(); ambient.current = null; }, []);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((cur) => {
      const next = { ...cur, ...p };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);
  const toggle = useCallback(() => setPrefs({ fx: !prefsRef.current.fx }), [setPrefs]);

  // Ambient follows the preference, but never starts before a user gesture
  useEffect(() => {
    if (prefs.ambient && gestured.current) startAmbient();
    if (!prefs.ambient) stopAmbient();
    if (eng.current) eng.current.master.gain.setTargetAtTime(prefs.volume * 0.9, eng.current.ctx.currentTime, 0.05);
  }, [prefs.ambient, prefs.volume, startAmbient, stopAmbient]);

  /* ---------------- Global delegation: every control gets a themed sound ---------------- */
  useEffect(() => {
    const SEL = "button, a[href], [role=button], [role=tab], [role=radio], [role=option], [role=switch], summary, input[type=checkbox], input[type=radio], select";
    const panOf = (el: Element) => {
      const r = el.getBoundingClientRect();
      return Math.max(-0.7, Math.min(0.7, ((r.left + r.width / 2) / window.innerWidth) * 1.4 - 0.7));
    };

    const onClick = (ev: MouseEvent) => {
      if (!gestured.current) { gestured.current = true; if (prefsRef.current.ambient) startAmbient(); if (eng.current) void eng.current.ctx.resume().then(() => setAudio(eng.current?.ctx.state === "running" ? "running" : "blocked")); }
      const el = (ev.target as Element)?.closest?.(SEL) as HTMLElement | null;
      if (!el || el.closest("[data-sound='off']")) return;
      if ((el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true") return;
      const explicit = el.getAttribute("data-sound") as Cue | null;
      const note = noteFor((el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 40));
      const pan = panOf(el);
      if (explicit) return play(explicit, { note, pan });
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) return play(el.checked ? "toggle-on" : "toggle-off", { note, pan });
      if (el.tagName === "SELECT") return play("select", { note, pan });
      // React updates aria-* after this event: the *old* value tells us the direction
      if (el.hasAttribute("aria-pressed")) return play(el.getAttribute("aria-pressed") === "true" ? "toggle-off" : "toggle-on", { note, pan });
      if (el.hasAttribute("aria-checked") || el.getAttribute("role") === "tab" || el.hasAttribute("aria-selected")) return play("select", { note, pan });
      if (el.hasAttribute("aria-expanded")) return play(el.getAttribute("aria-expanded") === "true" ? "close" : "open", { note, pan });
      if (el.classList.contains("btn-primary")) return play("press", { note, pan });
      if (el.classList.contains("btn-cyan")) return play("synapse", { note, pan });
      if (el.tagName === "A") {
        const a = el as HTMLAnchorElement;
        if (a.target === "_blank" || (a.host && a.host !== location.host)) return play("launch", { note, pan });
        return play("tap", { note, pan }); // route change adds the "nav" sweep
      }
      play("tap", { note, pan });
    };

    const onOver = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse") return;
      const el = (ev.target as Element)?.closest?.(".btn, .chip, nav a, [data-sound-hover]") as HTMLElement | null;
      if (!el || el.contains(ev.relatedTarget as Node)) return;
      play("hover", { note: noteFor(el.textContent ?? ""), pan: panOf(el) });
    };

    const onInput = (ev: Event) => {
      const el = ev.target as HTMLInputElement;
      if (el?.type !== "range") return;
      const min = +el.min || 0, max = +el.max || 100;
      const frac = (+el.value - min) / (max - min || 1);
      play("slide", { note: Math.round(frac * (SCALE.length - 1)), pan: frac * 1.2 - 0.6 });
    };

    document.addEventListener("click", onClick);
    document.addEventListener("pointerover", onOver);
    document.addEventListener("input", onInput);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("input", onInput);
    };
  }, [play, startAmbient]);

  // Clear the ref after closing: a remount (Strict Mode, hot reload) must build a fresh context, not reuse a closed one
  useEffect(() => () => { stopAmbient(); void eng.current?.ctx.close(); eng.current = null; }, [stopAmbient]);

  // Muting stops everything immediately, including the intro bed
  useEffect(() => { if (!prefs.fx) { introBed.current?.stop(0.3); introBed.current = null; try { speaking.current?.stop(); } catch {} speaking.current = null; } }, [prefs.fx]);

  const unlock = useCallback(async (): Promise<AudioState> => {
    const e = engine();
    if (!e) { setAudio("unavailable"); return "unavailable"; }
    try { await Promise.race([e.ctx.resume(), new Promise((r) => setTimeout(r, 300))]); } catch {}
    const st: AudioState = e.ctx.state === "running" ? "running" : "blocked";
    setAudio(st);
    return st;
  }, [engine]);

  const api = useMemo<SoundApi>(() => ({ prefs, enabled: prefs.fx, setPrefs, toggle, play, playNode, audio, unlock }), [prefs, setPrefs, toggle, play, playNode, audio, unlock]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
