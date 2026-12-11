"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft, X } from "lucide-react";
import { ALL_ROUTES } from "@/data/navigation";
import { INITIATIVES } from "@/data/initiatives";
import { GALLERY } from "@/data/gallery";
import { OPPORTUNITIES } from "@/data/opportunities";
import { PATHWAYS } from "@/data/applications";

interface Item { title: string; sub: string; href: string; group: string; external?: boolean }

function buildIndex(): Item[] {
  return [
    ...ALL_ROUTES.map((r) => ({ title: r.label, sub: r.desc, href: r.href, group: "Pages" })),
    ...INITIATIVES.map((i) => ({ title: i.name, sub: i.summary, href: `/people#${i.id}`, group: "Initiatives" })),
    ...PATHWAYS.map((p) => ({ title: p.name, sub: `Apply · ${p.kind}`, href: p.url, group: "Applications", external: true })),
    ...OPPORTUNITIES.map((o) => ({ title: o.title, sub: `${o.category} · ${o.status}`, href: `/opportunities?o=${o.id}`, group: "Opportunities" })),
    ...GALLERY.map((g) => ({ title: g.title, sub: g.tag, href: `/impact?item=${g.id}`, group: "Impact archive" })),
  ];
}

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const index = useMemo(() => buildIndex(), []);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return index.filter((i) => i.group === "Pages").slice(0, 10);
    const terms = t.split(/\s+/);
    return index
      .map((i) => {
        const hay = `${i.title} ${i.sub} ${i.group}`.toLowerCase();
        const ok = terms.every((w) => hay.includes(w));
        const score = ok ? (i.title.toLowerCase().includes(t) ? 2 : 1) : 0;
        return { i, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 14)
      .map((x) => x.i);
  }, [q, index]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  const close = () => { setQ(""); setActive(0); onClose(); };

  const go = (it: Item) => {
    close();
    if (it.external) window.open(it.href, "_blank", "noopener");
    else router.push(it.href);
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-void/70 px-4 pt-[12vh] backdrop-blur-sm" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search InteractUp"
        className="card w-full max-w-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
          if (e.key === "Enter" && results[active]) go(results[active]);
        }}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <Search className="h-5 w-5 text-slate" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            placeholder="Search pages, initiatives, applications, archive…"
            className="flex-1 bg-transparent text-base outline-none placeholder:text-slate"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `sr-${active}` : undefined}
          />
          <button onClick={close} className="rounded-md p-1 text-slate hover:text-star" aria-label="Close search">
            <X className="h-5 w-5" />
          </button>
        </div>
        <ul id="search-results" role="listbox" className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-4 py-10 text-center text-slate">No matches for “{q}”. Try “speaking”, “startup” or “immersion”.</li>
          )}
          {results.map((r, idx) => (
            <li
              key={r.group + r.title}
              id={`sr-${idx}`}
              role="option"
              aria-selected={idx === active}
              onMouseEnter={() => setActive(idx)}
              onClick={() => go(r)}
              className={`flex cursor-pointer items-center gap-4 rounded-xl px-4 py-3 ${idx === active ? "bg-cosmic/40" : ""}`}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{r.title}{r.external && <span className="ml-2 text-xs text-slate">↗ external</span>}</div>
                <div className="truncate text-sm text-slate">{r.sub}</div>
              </div>
              <span className="hidden font-mono text-[10px] uppercase tracking-widest text-slate sm:block">{r.group}</span>
              {idx === active && <CornerDownLeft className="h-4 w-4 text-cyan" aria-hidden />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
