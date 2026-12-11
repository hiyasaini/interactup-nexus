"use client";

import { useRef, useState } from "react";
import { Check, Copy, Download, BriefcaseBusiness, Share2, Wand2 } from "lucide-react";
import { toPng } from "html-to-image";
import { useSound } from "@/components/layout/SoundProvider";

/** The five accomplishment types of the official LinkedIn Portfolio Builder. */
const ACCOMPLISHMENTS = [
  { id: "fluency", label: "Completed a weekly Fluency Debate session", verb: "completed a weekly Fluency Debate session", tag: "#PublicSpeaking" },
  { id: "streak", label: "Earned a verified Streak Rewards certificate", verb: "earned a verified Streak Rewards certificate", tag: "#Consistency" },
  { id: "casing", label: "Solved a corporate case-study casing challenge", verb: "solved a corporate case-study challenge", tag: "#CaseStudy" },
  { id: "wellness", label: "Shared a wellness milestone in Connect Circle", verb: "reached a wellness milestone with my Connect Circle", tag: "#Wellbeing" },
  { id: "startup", label: "Pitched a co-created startup idea", verb: "pitched a startup idea we co-created", tag: "#Startups" },
] as const;

type Tone = "professional" | "warm" | "concise";

function clean(s: string) { return s.trim().replace(/\s+/g, " ").replace(/[.!]+$/, ""); }

export function generatePost(a: (typeof ACCOMPLISHMENTS)[number], win: string, learned: string, thanks: string, tone: Tone) {
  const w = clean(win), l = clean(learned), t = clean(thanks);
  const tags = `${a.tag} #InteractUp #Growth`;
  if (tone === "concise")
    return [`This week I ${a.verb} at InteractUp.`, w && `${w}.`, l && `Key takeaway: ${l}.`, t && `Thanks to ${t}.`].filter(Boolean).join("\n") + `\n\n${tags}`;
  if (tone === "warm")
    return [
      `A small win I want to celebrate 🌱`,
      "",
      `I ${a.verb} with the InteractUp community.`,
      w && `${w}.`,
      l && `\nWhat I'm taking away: ${l}.`,
      t && `\nGrateful to ${t} for the support.`,
      "",
      `If you're working on the same thing, let's connect.`,
      "",
      tags,
    ].filter((x) => typeof x === "string").join("\n").replace(/\n{3,}/g, "\n\n");
  return [
    `I recently ${a.verb} as part of InteractUp, a free student community for speaking, learning and building.`,
    "",
    w && `${w}.`,
    l && `\nOne lesson I'll carry forward: ${l}.`,
    t && `\nThank you to ${t}.`,
    "",
    `Always open to connecting with people building their communication and leadership skills.`,
    "",
    tags,
  ].filter((x) => typeof x === "string").join("\n").replace(/\n{3,}/g, "\n\n");
}

export function ProfileForge() {
  const [aid, setAid] = useState<(typeof ACCOMPLISHMENTS)[number]["id"]>("fluency");
  const [win, setWin] = useState("");
  const [learned, setLearned] = useState("");
  const [thanks, setThanks] = useState("");
  const [name, setName] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [post, setPost] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const { play } = useSound();
  const a = ACCOMPLISHMENTS.find((x) => x.id === aid)!;

  const generate = () => {
    if (clean(win).length < 10) { setErr("Describe your win in at least one short sentence — the post only uses what you write."); return; }
    setErr(null);
    setPost(generatePost(a, win, learned, thanks, tone));
    play("unlock");
  };

  const copy = async () => { await navigator.clipboard.writeText(post); setCopied(true); setTimeout(() => setCopied(false), 1800); };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ text: post }); } catch {} }
    else await copy();
  };
  const png = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    try {
      const url = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const link = document.createElement("a");
      link.download = `interactup-${aid}.png`; link.href = url; link.click();
    } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <form className="card space-y-6 p-6 sm:p-8" onSubmit={(e) => { e.preventDefault(); generate(); }} noValidate>
        <fieldset>
          <legend className="field-label">1 · Your accomplishment</legend>
          <div className="grid gap-2">
            {ACCOMPLISHMENTS.map((x) => (
              <label key={x.id} data-active={aid === x.id} className="achievement flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm">
                <input type="radio" name="acc" value={x.id} checked={aid === x.id} onChange={() => setAid(x.id)} className="accent-[#FFC477]" />{x.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="win" className="field-label">2 · Describe your win in one sentence <span className="text-solar">*</span></label>
          <textarea id="win" rows={2} className="field" value={win} onChange={(e) => setWin(e.target.value)} placeholder="e.g. I spoke for two minutes on an unseen topic without notes" aria-invalid={!!err} aria-describedby={err ? "win-err" : "win-help"} maxLength={240} />
          {err ? <p id="win-err" className="field-error">{err}</p> : <p id="win-help" className="mt-1 text-xs text-slate">Only write what actually happened. Nothing is added or exaggerated for you.</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="learned" className="field-label">What you learned (optional)</label><input id="learned" className="field" value={learned} onChange={(e) => setLearned(e.target.value)} maxLength={160} /></div>
          <div><label htmlFor="thanks" className="field-label">Who to thank (optional)</label><input id="thanks" className="field" value={thanks} onChange={(e) => setThanks(e.target.value)} maxLength={120} /></div>
        </div>
        <div><label htmlFor="pname" className="field-label">Your name for the graphic (optional)</label><input id="pname" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></div>
        <fieldset>
          <legend className="field-label">3 · Tone</legend>
          <div className="flex flex-wrap gap-2">
            {(["professional", "warm", "concise"] as Tone[]).map((t) => (
              <button type="button" key={t} aria-pressed={tone === t} className={`chip !px-4 !py-2 !text-sm capitalize ${tone === t ? "on" : ""}`} onClick={() => setTone(t)}>{t}</button>
            ))}
          </div>
        </fieldset>
        <button className="btn btn-primary"><Wand2 className="h-4 w-4" aria-hidden /> Generate post</button>
      </form>

      <div className="space-y-6">
        <div className="card p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-cyan to-violet font-display font-semibold text-void">{(name || "You")[0]}</span>
            <div><div className="font-semibold">{name || "Your name"}</div><div className="text-xs text-slate">InteractUp member · now</div></div>
          </div>
          <label htmlFor="post" className="sr-only">Generated post (editable)</label>
          <textarea id="post" rows={11} className="field mt-4 !bg-transparent !border-dashed" value={post} onChange={(e) => setPost(e.target.value)} placeholder="Your post appears here. You can edit it freely." />
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-ghost !py-2 !text-sm" onClick={copy} disabled={!post}>{copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}{copied ? "Copied" : "Copy"}</button>
            <a className={`btn btn-ghost !py-2 !text-sm ${!post ? "pointer-events-none opacity-50" : ""}`} aria-disabled={!post} href={`https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(post)}`} target="_blank" rel="noopener noreferrer"><BriefcaseBusiness className="h-4 w-4" aria-hidden /> Open in LinkedIn</a>
            <button className="btn btn-ghost !py-2 !text-sm" onClick={share} disabled={!post}><Share2 className="h-4 w-4" aria-hidden /> Share</button>
          </div>
          <p className="mt-3 text-xs text-slate">If LinkedIn opens an empty composer, paste — the post is copied when you press Copy.</p>
        </div>

        <div>
          <div className="achievement rounded-2xl border border-white/10" tabIndex={0} aria-label="Achievement graphic preview">
          <div ref={cardRef} className="relative aspect-[1.91/1] overflow-hidden rounded-2xl bg-[#080B18] p-8">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(56,217,245,.35),transparent_45%),radial-gradient(circle_at_10%_100%,rgba(137,91,255,.35),transparent_50%)]" />
            <div className="absolute right-8 top-8 flex gap-1.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: i < 3 ? "#38D9F5" : "#895BFF" }} />)}</div>
            <div className="relative flex h-full flex-col justify-between">
              <div className="font-mono text-xs uppercase tracking-[0.25em] text-cyan">InteractUp · achievement</div>
              <div>
                <div className="font-display text-[clamp(1.3rem,3.2vw,2rem)] font-semibold leading-tight text-[#F4F5FF]">{a.label}</div>
                <div className="mt-2 line-clamp-2 max-w-[90%] text-sm text-[#c9cfe0]">{clean(win) || "Your one-sentence win appears here."}</div>
              </div>
              <div className="flex items-end justify-between text-sm text-[#F4F5FF]"><span>{name || " "}</span><span className="font-display font-semibold tracking-[0.18em]">INTERACT<span className="text-cyan">UP</span></span></div>
            </div>
          </div>
          </div>
          <button className="btn btn-cyan mt-4 !py-2 !text-sm" onClick={png} disabled={busy}><Download className="h-4 w-4" aria-hidden /> {busy ? "Rendering…" : "Download graphic (PNG)"}</button>
        </div>
      </div>
    </div>
  );
}
