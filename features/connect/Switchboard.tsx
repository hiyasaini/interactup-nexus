"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, FileText, MessageCircle } from "lucide-react";
import { PATHWAYS, type Pathway } from "@/data/applications";
import { NODES } from "@/data/navigation";

const ICON = { WhatsApp: MessageCircle, "Google Form": FileText, "LinkedIn link": BriefcaseBusiness } as const;
type Filter = "all" | "free" | Pathway["node"];

function nodeOf(p: Pathway) {
  return NODES.find((n) => n.key === p.node)!;
}

function Detail({ p, index }: { p: Pathway; index: number }) {
  const node = nodeOf(p);
  const Icon = ICON[p.kind];
  const paid = p.cost.startsWith("Paid");
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -right-28 -top-28 h-64 w-64 rounded-full opacity-25 blur-3xl" style={{ background: node.color }} />
      <div className="relative">
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em]">
          <span className="text-slate">Door {String(index + 1).padStart(2, "0")}</span>
          <span className="h-px flex-1 bg-line" />
          <span style={{ color: `color-mix(in srgb, ${node.color} 70%, white)` }}>{node.label} node</span>{/* lightened: ≥ 4.5:1 on the card for every node colour */}
        </div>
        <h2 className="mt-6 font-display text-3xl font-semibold leading-tight sm:text-4xl">{p.name}</h2>
        <p className="mt-4 max-w-prose text-lg text-star/80">{p.description}</p>
        <dl className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          <div className="bg-void/90 p-4"><dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate">Who it&apos;s for</dt><dd className="mt-1.5 text-sm">{p.eligibility}</dd></div>
          <div className="bg-void/90 p-4"><dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate">Cost</dt><dd className={`mt-1.5 text-sm ${paid ? "text-solar" : "text-cyan"}`}>{p.cost}</dd></div>
          <div className="bg-void/90 p-4"><dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate">Opens</dt><dd className="mt-1.5 flex items-center gap-1.5 text-sm"><Icon className="h-4 w-4" aria-hidden />{p.kind}</dd></div>
        </dl>
        <a href={p.url} target="_blank" rel="noopener noreferrer" data-sound="launch" className="btn btn-primary mt-8">
          Open the official {p.kind === "WhatsApp" ? "channel" : "form"} <span className="sr-only">for {p.name} (opens in a new tab)</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
        <p className="mt-3 text-xs text-slate">Goes straight to InteractUp&apos;s own {p.kind}. This site doesn&apos;t collect anything on this route.</p>
      </div>
    </div>
  );
}

export function Switchboard() {
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState(PATHWAYS[0].id);

  const nodesPresent = useMemo(() => NODES.filter((n) => PATHWAYS.some((p) => p.node === n.key)), []);
  const visible = PATHWAYS.filter((p) => (filter === "all" ? true : filter === "free" ? !p.cost.startsWith("Paid") : p.node === filter));
  const current = visible.find((p) => p.id === selected) ?? visible[0];
  const currentIndex = PATHWAYS.findIndex((p) => p.id === current?.id);

  const chips: { key: Filter; label: string; color?: string; count: number }[] = [
    { key: "all", label: "All doors", count: PATHWAYS.length },
    { key: "free", label: "Free only", count: PATHWAYS.filter((p) => !p.cost.startsWith("Paid")).length },
    ...nodesPresent.map((n) => ({ key: n.key as Filter, label: n.label, color: n.color, count: PATHWAYS.filter((p) => p.node === n.key).length })),
  ];

  return (
    <div>
      <div role="group" aria-label="Filter pathways" className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            aria-pressed={filter === c.key}
            data-sound="select"
            onClick={() => setFilter(c.key)}
            className={`chip gap-2 ${filter === c.key ? "border-star/60 bg-star/10 text-star" : ""}`}
          >
            {c.color && <span className="h-2 w-2 rounded-full" style={{ background: c.color }} aria-hidden />}
            {c.label}
            <span className="font-mono text-[10px] text-slate">{c.count}</span>
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ol className="divide-y divide-line border-y border-line" aria-label="Application pathways">
          {visible.map((p) => {
            const node = nodeOf(p);
            const active = p.id === current?.id;
            const idx = PATHWAYS.findIndex((x) => x.id === p.id);
            return (
              <li key={p.id}>
                <div className={`relative flex items-center gap-3 transition-colors ${active ? "bg-cosmic/20" : "hover:bg-cosmic/10"}`}>
                  <span className={`absolute inset-y-0 left-0 w-0.5 transition-opacity ${active ? "opacity-100" : "opacity-0"}`} style={{ background: node.color }} aria-hidden />
                  <button
                    type="button"
                    aria-expanded={active}
                    aria-controls="switchboard-detail"
                    data-sound="tap"
                    onClick={() => setSelected(p.id)}
                    className="flex min-w-0 flex-1 items-center gap-4 py-4 pl-4 text-left"
                  >
                    <span className="font-mono text-xs text-slate">{String(idx + 1).padStart(2, "0")}</span>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: node.color, boxShadow: active ? `0 0 14px ${node.color}` : "none" }} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className={`block font-display text-lg leading-snug sm:truncate font-semibold ${active ? "text-star" : "text-star/85"}`}>{p.name}</span>
                      <span className="mt-0.5 block text-xs text-slate sm:truncate">{p.eligibility} · {p.cost.startsWith("Paid") ? "Paid" : "Free"}</span>
                    </span>
                  </button>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" data-sound="launch" className="mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-slate transition-colors hover:border-cyan hover:text-star">
                    <ArrowUpRight className="h-4 w-4" aria-hidden />
                    <span className="sr-only">Open {p.name} (opens in a new tab)</span>
                  </a>
                </div>
                {active && (
                  <div className="overflow-hidden border-t border-line px-4 py-6 lg:hidden">
                    <Detail p={p} index={idx} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <aside id="switchboard-detail" aria-live="polite" className="hidden lg:block">
          {current && (
            <div key={current.id} className="card sticky top-28 overflow-hidden p-8 [animation:page-in_.45s_ease-out]">
              <Detail p={current} index={currentIndex} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
