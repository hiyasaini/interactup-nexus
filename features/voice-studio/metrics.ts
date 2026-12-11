import { FILLERS } from "@/data/prompts";

const STOP = new Set(
  "why how should the and for with than this that you your what less more into next under been from most over are can our all is a an in to of on by at my his her their its it we they i me us them he she was were be being have has had do does did but so if or as because very just now then there here also too any some would could will about if".split(" "),
);

export interface SpeechReport {
  words: number;
  durationSec: number;
  wpm: number;
  fillers: { word: string; count: number }[];
  fillerTotal: number;
  fillerRate: number; // per 100 words
  topicOverlap: number; // 0..1 heuristic
  topicWordsUsed: string[];
  paceBand: "too slow" | "measured" | "conversational" | "fast" | "very fast" | "n/a";
  fluencyIndex: number; // 0..100 heuristic
  notes: string[];
}

export function tokenize(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, " ").split(/\s+/).filter(Boolean);
}

export function countFillers(text: string) {
  const lower = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, " ")} `;
  const out: { word: string; count: number }[] = [];
  for (const f of FILLERS) {
    const re = new RegExp(`\\s${f.replace(/ /g, "\\s+")}(?=\\s)`, "g");
    const n = (lower.match(re) ?? []).length;
    if (n) out.push({ word: f, count: n });
  }
  return out.sort((a, b) => b.count - a.count);
}

export function analyse(transcript: string, durationSec: number, topic: string): SpeechReport {
  const toks = tokenize(transcript);
  const words = toks.length;
  const dur = Math.max(1, durationSec);
  const wpm = words ? Math.round((words / dur) * 60) : 0;
  const fillers = countFillers(transcript);
  const fillerTotal = fillers.reduce((s, f) => s + f.count, 0);
  const fillerRate = words ? (fillerTotal / words) * 100 : 0;

  const topicWords = [...new Set(tokenize(topic).filter((w) => w.length > 3 && !STOP.has(w)))];
  const used = topicWords.filter((w) => toks.some((t) => t.startsWith(w.slice(0, Math.max(4, w.length - 2)))));
  const topicOverlap = topicWords.length ? used.length / topicWords.length : 0;

  const paceBand: SpeechReport["paceBand"] =
    !words ? "n/a" : wpm < 90 ? "too slow" : wpm < 120 ? "measured" : wpm <= 165 ? "conversational" : wpm <= 190 ? "fast" : "very fast";

  // Heuristic fluency index: rewards a conversational pace and low filler use. Transparent formula.
  let fluencyIndex = 0;
  if (words >= 5) {
    const paceScore = wpm >= 120 && wpm <= 165 ? 1 : wpm >= 100 && wpm <= 185 ? 0.75 : 0.45;
    const fillerScore = Math.max(0, 1 - fillerRate / 12);
    const lengthScore = Math.min(1, words / 50);
    fluencyIndex = Math.round((paceScore * 0.4 + fillerScore * 0.4 + lengthScore * 0.2) * 100);
  }

  const notes: string[] = [];
  if (!words) notes.push("No words were transcribed. Check your microphone, or type what you said in the manual transcript box.");
  else {
    if (words < 20) notes.push("Very short answer. Aim to fill most of the 30 seconds — around 60–80 words.");
    if (paceBand === "too slow") notes.push("Your pace was slow. Pauses are fine, but try connecting ideas faster.");
    if (paceBand === "fast" || paceBand === "very fast") notes.push("You spoke quickly. Slow down at key points so listeners can follow.");
    if (fillerRate > 6) notes.push(`Fillers made up ${fillerRate.toFixed(1)}% of your words. Try a silent pause instead of “${fillers[0]?.word}”.`);
    else if (fillerTotal === 0) notes.push("No filler words detected. Clean delivery.");
    if (topicOverlap < 0.2 && topicWords.length) notes.push("Few of the topic's key words appeared. Restate the topic in your opening line.");
  }
  return { words, durationSec: Math.round(dur), wpm, fillers, fillerTotal, fillerRate, topicOverlap, topicWordsUsed: used, paceBand, fluencyIndex, notes };
}
