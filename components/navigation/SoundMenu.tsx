"use client";

import { useEffect, useRef, useState } from "react";
import { VolumeX } from "lucide-react";
import { useSound } from "@/components/layout/SoundProvider";

function Switch({ id, label, hint, on, onChange }: { id: string; label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <label htmlFor={id} className="block text-sm font-medium">{label}</label>
        <p className="text-xs text-slate">{hint}</p>
      </div>
      <button
        id={id}
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-cyan" : "bg-line"}`}
      >
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-star shadow transition-transform duration-300 ${on ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );
}

export function SoundMenu() {
  const { prefs, setPrefs, audio } = useSound();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const anyOn = prefs.fx || prefs.ambient;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", onDoc);
    window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onDoc); window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Sound settings (${anyOn ? (audio === "blocked" ? "on — waiting for your first click to allow audio" : "on") : "off"})`}
        className={`grid h-9 w-9 place-items-center rounded-full border ${anyOn ? "border-cyan/60 text-cyan" : "border-line text-slate hover:text-star"}`}
      >
        {anyOn ? (
          <span className="flex h-4 items-end gap-[3px]" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`w-[3px] rounded-full bg-current ${audio === "blocked" ? "h-1.5 opacity-60" : "eq-bar"}`} style={{ animationDelay: `${i * 0.13}s` }} />
            ))}
          </span>
        ) : <VolumeX className="h-4 w-4" aria-hidden />}
      </button>
      {open && (
        <div role="dialog" aria-label="Sound settings" className="card rise absolute right-0 top-full mt-3 w-72 p-4 shadow-2xl shadow-black/60" style={{ animationDuration: ".3s" }}>
          <p className="eyebrow">Sound design</p>
          <div className="mt-1 divide-y divide-line">
            <Switch id="snd-fx" label="Interface sounds" hint="Every press, toggle and page jump, tuned to one scale." on={prefs.fx} onChange={(v) => setPrefs({ fx: v })} />
            <Switch id="snd-amb" label="Ambient soundscape" hint="A slow cosmic drone with distant pings." on={prefs.ambient} onChange={(v) => setPrefs({ ambient: v })} />
            <div className="py-3">
              <label htmlFor="snd-vol" className="flex justify-between text-sm font-medium">Volume <output className="font-mono text-cyan">{Math.round(prefs.volume * 100)}%</output></label>
              <input id="snd-vol" type="range" min={0} max={1} step={0.05} value={prefs.volume} onChange={(e) => setPrefs({ volume: +e.target.value })} className="mt-2 w-full accent-[#38D9F5]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
