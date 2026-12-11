"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy, Mic, MicOff, RefreshCw, Shuffle, Square, Share2, Check, Info, Download } from "lucide-react";
import { SPEAKING_TOPICS, TOPIC_CATEGORIES, type TopicCategory } from "@/data/prompts";
import { OFFICIAL } from "@/data/links";
import { analyse, type SpeechReport } from "./metrics";
import { useSound } from "@/components/layout/SoundProvider";
import dynamic from "next/dynamic";
import { Stage } from "@/components/3d/engine/Stage";

const VoiceScene = dynamic(() => import("@/components/3d/scenes/VoiceScene"), { ssr: false });

type Phase = "idle" | "requesting" | "monitor" | "countdown" | "recording" | "processing" | "done" | "denied";
const LIMIT = 30;

interface SR extends EventTarget {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
}
type SRCtor = new () => SR;

function getSR(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface Support { secure: boolean; mic: boolean; recorder: boolean; audio: boolean; speech: boolean }

export function VoiceStudio() {
  const [manualOpen, setManualOpen] = useState(false);
  const { play } = useSound();
  const [category, setCategory] = useState<TopicCategory | "All">("All");
  const [topicIdx, setTopicIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [manual, setManual] = useState("");
  const [report, setReport] = useState<SpeechReport | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [support, setSupport] = useState<Support | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Live microphone amplitude (0–1), shared with the 3D microphone. */
  const levelRef = useRef(0);
  /** Live frequency spectrum from the analyser (real audio), shared with the 3D microphone. */
  const spectrumRef = useRef<Uint8Array | null>(null);
  /** Loudness envelope of the last recording (one value per 100 ms) — replayed by the 3D stage afterwards. */
  const envelopeRef = useRef<number[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const srRef = useRef<SR | null>(null);
  const rafRef = useRef<number>(0);
  const startedAt = useRef(0);
  const timerRef = useRef<number>(0);
  const finalRef = useRef("");
  const recordingRef = useRef(false);

  const pool = useMemo(() => SPEAKING_TOPICS.filter((t) => category === "All" || t.category === category), [category]);
  const topic = pool[topicIdx % pool.length];

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection must run in the browser
    setSupport({
      secure: window.isSecureContext,
      mic: !!navigator.mediaDevices?.getUserMedia,
      recorder: typeof window.MediaRecorder !== "undefined",
      audio: !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext),
      speech: !!getSR(),
    });
    setTopicIdx(Math.floor(Math.random() * SPEAKING_TOPICS.length));
  }, []);

  const shuffle = () => {
    setTopicIdx((i) => (pool.length > 1 ? (i + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length : i));
  };

  const drawIdle = useCallback(() => {
    const c = canvasRef.current; if (!c) return;
    const g = c.getContext("2d")!; const w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(56,217,245,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }, []);

  const teardown = useCallback(() => {
    recordingRef.current = false;
    levelRef.current = 0;
    spectrumRef.current = null;
    cancelAnimationFrame(rafRef.current);
    clearInterval(timerRef.current);
    try { srRef.current?.abort(); } catch {}
    srRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
  }, []);

  useEffect(() => { drawIdle(); return () => teardown(); }, [drawIdle, teardown]);

  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  const draw = useCallback(() => {
    const c = canvasRef.current, an = analyserRef.current;
    if (!c || !an) return;
    const g = c.getContext("2d")!;
    const w = c.width, h = c.height;
    const time = new Uint8Array(an.fftSize);
    const freq = new Uint8Array(an.frequencyBinCount);
    const loop = () => {
      an.getByteTimeDomainData(time);
      let sum = 0;
      for (let i = 0; i < time.length; i++) { const v = (time[i] - 128) / 128; sum += v * v; }
      levelRef.current = Math.min(1, Math.sqrt(sum / time.length) * 4.5);
      an.getByteFrequencyData(freq);
      spectrumRef.current = freq;
      g.clearRect(0, 0, w, h);
      // frequency bars
      const bars = 64, bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const v = freq[Math.floor((i / bars) * freq.length * 0.6)] / 255;
        const bh = v * h * 0.9;
        g.fillStyle = `rgba(137,91,255,${0.15 + v * 0.5})`;
        g.fillRect(i * bw + 1, (h - bh) / 2, bw - 2, bh);
      }
      // waveform
      g.lineWidth = 2.5; g.strokeStyle = "#38D9F5"; g.shadowColor = "#38D9F5"; g.shadowBlur = 12;
      g.beginPath();
      for (let i = 0; i < time.length; i++) {
        const x = (i / (time.length - 1)) * w;
        const y = (time[i] / 255) * h;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke(); g.shadowBlur = 0;
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
  }, []);

  const finish = useCallback(() => {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    const dur = Math.min(LIMIT, (performance.now() - startedAt.current) / 1000);
    clearInterval(timerRef.current);
    cancelAnimationFrame(rafRef.current);
    levelRef.current = 0;
    spectrumRef.current = null;
    try { srRef.current?.stop(); } catch {}
    if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop();
    play("record-stop");
    setPhase("processing"); // real work: waiting for the recogniser's last result and the recording to close
    // Give the recogniser a moment to deliver its last final result
    setTimeout(() => {
      const text = finalRef.current.trim();
      setManual(text);
      setReport(analyse(text, dur, topic.topic));
      setElapsed(dur);
      setInterim("");
      setPhase("done");
      streamRef.current?.getTracks().forEach((t) => t.stop());
      void ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
      drawIdle();
    }, 700);
  }, [play, topic, drawIdle]);

  /** Open the microphone and its analyser (shared by the mic check and the challenge). */
  const openMic = async (): Promise<MediaStream | null> => {
    if (streamRef.current && ctxRef.current) return streamRef.current; // already open (mic check)
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setPhase("denied");
      return null;
    }
    streamRef.current = stream;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new AC();
    ctxRef.current = ac;
    const src = ac.createMediaStreamSource(stream);
    const an = ac.createAnalyser();
    an.fftSize = 2048; an.smoothingTimeConstant = 0.75;
    src.connect(an);
    analyserRef.current = an;
    return stream;
  };

  /** Mic check: the 3D microphone and waveform react to your voice, nothing is recorded. */
  const startMonitor = async () => {
    setError(null);
    if (!support?.mic || !support.secure) { setError("The microphone needs a secure (https) page and a browser with microphone access."); return; }
    setPhase("requesting");
    const stream = await openMic();
    if (!stream) return;
    setPhase("monitor");
    cancelAnimationFrame(rafRef.current);
    draw();
  };
  const stopMonitor = () => { teardown(); drawIdle(); setPhase("idle"); };

  const start = async () => {
    setError(null); setReport(null); setFinalText(""); setInterim(""); finalRef.current = "";
    if (audioUrl) { URL.revokeObjectURL(audioUrl); setAudioUrl(null); }
    if (!support?.mic || !support.secure) { setError("Recording needs a secure (https) page and a browser with microphone access."); return; }
    setPhase("requesting");
    const stream = await openMic();
    if (!stream) return;
    cancelAnimationFrame(rafRef.current);
    envelopeRef.current = [];

    setPhase("countdown");
    for (let i = 3; i > 0; i--) { setCount(i); play("tick"); await new Promise((r) => setTimeout(r, 750)); }

    // Recording (kept only in this browser)
    if (support.recorder) {
      chunks.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => setAudioUrl(URL.createObjectURL(new Blob(chunks.current, { type: rec.mimeType || "audio/webm" })));
      rec.start();
      recRef.current = rec;
    }
    // Live transcription where supported
    const SRC = getSR();
    if (SRC) {
      const sr = new SRC();
      sr.lang = "en-IN"; sr.continuous = true; sr.interimResults = true;
      sr.onresult = (e) => {
        let interimText = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalRef.current += r[0].transcript + " ";
          else interimText += r[0].transcript;
        }
        setFinalText(finalRef.current);
        setInterim(interimText);
      };
      sr.onerror = (e) => { if (e.error === "not-allowed") setError("Speech recognition was blocked. Your audio is still being recorded; you can type a transcript afterwards."); };
      sr.onend = () => { if (recordingRef.current) { try { sr.start(); } catch {} } };
      try { sr.start(); srRef.current = sr; } catch {}
    }

    recordingRef.current = true;
    startedAt.current = performance.now();
    setElapsed(0);
    setPhase("recording");
    play("record-start");
    draw();
    timerRef.current = window.setInterval(() => {
      const s = (performance.now() - startedAt.current) / 1000;
      envelopeRef.current.push(levelRef.current);
      setElapsed(s);
      if (s >= LIMIT) finish();
    }, 100);
  };

  const recalc = () => setReport(analyse(manual, elapsed || LIMIT, topic.topic));

  const reportText = report
    ? `🎙️ InteractUp Voice Studio — 30-second challenge\nTopic: "${topic.topic}"\nDuration: ${report.durationSec}s · Words: ${report.words} · Pace: ${report.wpm} WPM (${report.paceBand})\nFiller words: ${report.fillerTotal}${report.fillers.length ? ` (${report.fillers.map((f) => `${f.word}×${f.count}`).join(", ")})` : ""}\nFluency index (heuristic): ${report.fluencyIndex}/100\nTry it: ${typeof window !== "undefined" ? window.location.origin : ""}/voice`
    : "";

  const sceneState = phase === "recording" || phase === "monitor" ? "listening" : phase === "countdown" ? "ready" : phase === "processing" ? "processing" : phase === "done" ? "result" : "idle";
  const remaining = Math.max(0, LIMIT - elapsed);
  const ring = 2 * Math.PI * 54;

  // After a round with no captured transcript, open the manual transcript so the scorecard can be completed.
  useEffect(() => { if (phase === "done" && !finalText) setManualOpen(true); }, [phase, finalText]); // eslint-disable-line react-hooks/set-state-in-effect

  return (
    <div>
      {/* The speaking environment: a full-bleed stage with the microphone as the centrepiece */}
      <div className="relative left-1/2 w-screen -translate-x-1/2 bg-[radial-gradient(ellipse_55%_70%_at_30%_50%,#0F2A45_0%,#0B1530_45%,#080B18_80%)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-void to-transparent" />
        <div className="shell relative grid items-center gap-8 py-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:py-12">
          <div className="relative">
        <Stage
          className="h-[min(64vh,620px)] min-h-[360px] [mask-image:radial-gradient(ellipse_70%_72%_at_50%_50%,#000_55%,transparent_100%)]"
          label="Studio microphone that reacts to your voice"
          render={(q, paused) => <VoiceScene quality={q} paused={paused} levelRef={levelRef} spectrumRef={spectrumRef} envelopeRef={envelopeRef} state={sceneState} tone={report && (report.paceBand === "measured" || report.paceBand === "conversational") ? "cool" : "warm"} />}
          fallback={<div className="absolute inset-0 grid place-items-center"><span className={`grid h-28 w-28 place-items-center rounded-full border border-cyan/40 bg-cyan/10 ${phase === "recording" ? "animate-pulse" : ""}`}><Mic className="h-12 w-12 text-cyan" aria-hidden /></span></div>}
        />
        {/* status of the microphone, always in words as well as in light */}
        <span
          role="status"
          className={`absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] backdrop-blur ${
            phase === "recording" ? "bg-[#FF5A5A]/15 text-[#ff9b9b]" : phase === "monitor" ? "bg-cyan/15 text-cyan" : phase === "processing" ? "bg-violet/20 text-[#cdb8ff]" : phase === "done" ? "bg-solar/15 text-solar" : "bg-void/60 text-slate"
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${phase === "recording" ? "animate-pulse bg-[#FF5A5A]" : phase === "monitor" ? "animate-pulse bg-cyan" : phase === "processing" ? "animate-spin rounded-[2px] bg-[#cdb8ff]" : phase === "done" ? "bg-solar" : "bg-slate/60"}`} aria-hidden />
          {{ idle: "Mic idle", requesting: "Asking for the microphone…", monitor: "Mic check · listening", countdown: `Get ready · ${count}`, recording: "Recording · listening", processing: "Processing your speech…", done: "Scorecard ready", denied: "Microphone blocked" }[phase]}
        </span>
        {(phase === "idle" || phase === "done" || phase === "monitor") && (
          <button
            type="button"
            onClick={phase === "monitor" ? stopMonitor : startMonitor}
            className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-cyan/30 bg-void/70 px-4 py-2 text-sm text-star/90 backdrop-blur transition-colors hover:border-cyan/70 hover:text-star"
          >
            {phase === "monitor" ? <><MicOff className="h-4 w-4" aria-hidden /> Stop mic check</> : <><Mic className="h-4 w-4 text-cyan" aria-hidden /> Test your microphone</>}
          </button>
        )}
          </div>

          <div className="relative">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Topic category">
          {(["All", ...TOPIC_CATEGORIES] as const).map((c) => (
            <button key={c} className={`chip ${category === c ? "on" : ""}`} aria-pressed={category === c} disabled={phase === "recording" || phase === "countdown"} onClick={() => { setCategory(c); setTopicIdx(0); }}>{c}</button>
          ))}
        </div>

        <div className="mt-8">
          <p className="eyebrow">Your topic · {topic.category}</p>
          <p className="mt-3 min-h-[5.5rem] font-display text-[clamp(1.5rem,3vw,2.3rem)] font-semibold leading-tight text-balance" aria-live="polite">“{topic.topic}”</p>
        </div>

        <div className="mt-6 flex items-center gap-6">
          <div className="relative grid h-32 w-32 shrink-0 place-items-center">
            <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="54" fill="none" stroke="#1c2642" strokeWidth="6" />
              <circle cx="60" cy="60" r="54" fill="none" stroke={remaining < 6 && phase === "recording" ? "#FF914D" : "#38D9F5"} strokeWidth="6" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * (1 - (phase === "recording" ? remaining / LIMIT : 1))} style={{ transition: "stroke-dashoffset .1s linear" }} />
            </svg>
            <div className="text-center" role="timer" aria-live="off">
              <div className="font-display text-4xl font-semibold tabular-nums">{phase === "countdown" ? count : Math.ceil(phase === "recording" ? remaining : LIMIT)}</div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate">{phase === "countdown" ? "get ready" : "seconds"}</div>
            </div>
          </div>
          <canvas ref={canvasRef} width={640} height={160} className="h-24 w-full min-w-0 rounded-xl bg-void/60" aria-label="Live audio waveform" role="img" />
        </div>

        <div className="mt-6 min-h-[4.5rem] rounded-xl border border-line bg-void/50 p-4 text-sm" aria-live="polite">
          <span className="font-mono text-[10px] uppercase tracking-widest text-slate">Live transcript</span>
          <p className="mt-1 text-star/90">
            {finalText}<span className="text-slate">{interim}</span>
            {!finalText && !interim && <span className="text-slate">{phase === "recording" ? (support?.speech ? "Listening…" : "Live transcription isn't available in this browser — you can type it after.") : "Your words will appear here as you speak."}</span>}
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {phase === "recording" ? (
            <button className="btn btn-primary" onClick={finish}><Square className="h-4 w-4" aria-hidden /> Stop now</button>
          ) : (
            <button className="btn btn-cyan" onClick={start} disabled={phase === "requesting" || phase === "countdown" || phase === "processing"}>
              <Mic className="h-4 w-4" aria-hidden /> {phase === "done" ? "Try again" : phase === "requesting" ? "Waiting for microphone…" : "Start 30-second challenge"}
            </button>
          )}
          <button className="btn btn-ghost" onClick={shuffle} disabled={phase === "recording" || phase === "countdown"}><Shuffle className="h-4 w-4" aria-hidden /> New topic</button>
        </div>
        {phase === "denied" && (
          <p role="alert" className="mt-4 rounded-xl border border-solar/40 bg-solar/10 p-4 text-sm">
            Microphone access was blocked. Allow it from the address bar&apos;s site settings and press Start again — or skip recording and type what you&apos;d say in the transcript box to get text-based feedback.
          </p>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-[#ff9b8a]">{error}</p>}
        <p className="mt-6 text-xs text-slate">Your recording never leaves this device. Nothing is uploaded; closing the page discards it.</p>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-void to-transparent" />
      </div>

      {/* Results first; tools and diagnostics stay secondary */}
      <div className="mt-14 grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="rounded-[1.75rem] border border-cyan/20 bg-[linear-gradient(160deg,rgba(56,217,245,.08),rgba(8,11,24,.2)_50%)] p-6 sm:p-10">
          <p className="eyebrow">Scorecard</p>
          <h2 className="mt-2 font-display text-3xl font-semibold">How that round went</h2>
          {!report ? (
            <p className="mt-3 text-sm text-star/70">Finish a round to see your scorecard. You&apos;ll get measured numbers (duration, words, pace, fillers) and two clearly labelled heuristics.</p>
          ) : (
            <>
              <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Metric label="Duration" value={`${report.durationSec}s`} tag="measured" />
                <Metric label="Words" value={String(report.words)} tag="from transcript" />
                <Metric label="Pace" value={`${report.wpm} WPM`} sub={report.paceBand} tag="from transcript" />
                <Metric label="Filler words" value={String(report.fillerTotal)} sub={report.words ? `${report.fillerRate.toFixed(1)}% of words` : ""} tag="from transcript" />
                <Metric label="Fluency index" value={`${report.fluencyIndex}/100`} tag="heuristic" />
                <Metric label="Topic words used" value={`${Math.round(report.topicOverlap * 100)}%`} sub={report.topicWordsUsed.slice(0, 3).join(", ")} tag="heuristic" />
              </dl>
              {report.fillers.length > 0 && (
                <p className="mt-4 text-sm text-star/80">Fillers: {report.fillers.map((f) => <span key={f.word} className="mr-2 inline-block rounded-md bg-solar/15 px-2 py-0.5 text-solar">{f.word} ×{f.count}</span>)}</p>
              )}
              <ul className="mt-5 space-y-2 text-sm text-star/85">
                {report.notes.map((n) => <li key={n} className="flex gap-2"><span className="text-cyan" aria-hidden>→</span>{n}</li>)}
              </ul>
              {audioUrl && (
                <div className="mt-5">
                  <p className="mb-2 text-sm text-slate">Listen back</p>
                  <audio controls src={audioUrl} className="w-full" />
                  <a href={audioUrl} download="interactup-voice-studio.webm" className="mt-2 inline-flex items-center gap-1 text-sm text-cyan hover:underline"><Download className="h-4 w-4" aria-hidden /> Download recording</a>
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-2">
                <button className="btn btn-ghost !py-2 !text-sm" onClick={async () => { await navigator.clipboard.writeText(reportText); setCopied(true); setTimeout(() => setCopied(false), 1800); }}>
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Copied" : "Copy report"}
                </button>
                <a className="btn btn-ghost !py-2 !text-sm" href={`https://wa.me/?text=${encodeURIComponent(reportText)}`} target="_blank" rel="noopener noreferrer"><Share2 className="h-4 w-4" aria-hidden /> Share on WhatsApp</a>
                <a className="btn btn-cyan !py-2 !text-sm" href={OFFICIAL.speakingChallengeCommunity} target="_blank" rel="noopener noreferrer">Join the speaking community</a>
              </div>
            </>
          )}
        </div>
        <div className="space-y-3">
          <p className="eyebrow !text-slate">Tools &amp; diagnostics</p>
        <details open={manualOpen} onToggle={(e) => setManualOpen((e.currentTarget as HTMLDetailsElement).open)} className="group rounded-2xl border border-line bg-panel/40 p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between font-display text-base font-semibold">Manual transcript <span className="text-slate transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
          <label htmlFor="manual" className="sr-only">Manual transcript</label>
          <p className="mt-1 text-sm text-star/70">Correct the transcript, or type what you said if your browser can&apos;t transcribe. Then recalculate.</p>
          <textarea id="manual" rows={5} className="field mt-3" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Type or paste what you said…" />
          <button className="btn btn-ghost mt-3 !py-2 !text-sm" onClick={recalc} disabled={!manual.trim()}><RefreshCw className="h-4 w-4" aria-hidden /> Recalculate</button>
        </details>
        <details className="group rounded-2xl border border-line bg-panel/40 p-5 text-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between font-display text-base font-semibold"><span className="flex items-center gap-2"><Info className="h-4 w-4" aria-hidden /> How the numbers work</span><span className="text-slate transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
          <ul className="mt-4 space-y-2 text-star/80">
            <li><b>Measured:</b> duration is timed by your browser. Words, pace (words ÷ minutes) and fillers are counted from the transcript, so they are only as accurate as the transcript.</li>
            <li><b>Heuristic — fluency index:</b> 40% pace in the 120–165 WPM range, 40% low filler rate, 20% answer length. A practice signal, not an assessment.</li>
            <li><b>Heuristic — topic words used:</b> the share of the topic&apos;s key words you said. It cannot judge whether your argument was relevant or good.</li>
            <li>We do not estimate confidence, emotion or quality from your voice or waveform.</li>
          </ul>
        </details>
        {support && (
          <details className="group rounded-2xl border border-line bg-panel/40 p-5 text-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between font-display text-base font-semibold">Browser check <span className="text-slate transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
            <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {[
                ["Secure page (https)", support.secure],
                ["Microphone access", support.mic],
                ["Audio recording", support.recorder],
                ["Live waveform", support.audio],
                ["Live transcription", support.speech],
              ].map(([k, ok]) => (
                <li key={String(k)} className="flex items-center gap-2"><span className={ok ? "text-cyan" : "text-solar"} aria-hidden>{ok ? "●" : "○"}</span>{k}<span className="sr-only">{ok ? "supported" : "not supported"}</span>{!ok && <span className="text-slate">— not available</span>}</li>
              ))}
            </ul>
            {!support.speech && <p className="mt-3 text-slate">Live transcription works in Chrome and Edge. In other browsers you can still record and type a transcript.</p>}
          </details>
        )}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, sub, tag }: { label: string; value: string; sub?: string; tag: "measured" | "from transcript" | "heuristic" }) {
  return (
    <div className="rounded-xl border border-line bg-void/50 p-4">
      <dt className="flex items-center justify-between text-xs text-slate">{label}<span className={tag === "heuristic" ? "text-violet" : "text-cyan"}>{tag}</span></dt>
      <dd className="mt-1 font-display text-2xl font-semibold tabular-nums">{value}</dd>
      {sub && <dd className="text-xs text-slate">{sub}</dd>}
    </div>
  );
}
