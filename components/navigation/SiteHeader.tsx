"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Search, X, UserRound } from "lucide-react";
import { NAV } from "@/data/navigation";
import { Logo } from "./Logo";
import { SearchPalette } from "./SearchPalette";
import { SoundMenu } from "./SoundMenu";
import { useSound } from "@/components/layout/SoundProvider";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { play } = useSound();
  const navRef = useRef<HTMLElement>(null);
  const firstRoute = useRef(true);
  const headerRef = useRef<HTMLElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [menuPos, setMenuPos] = useState<{ left: number; top: number; width: number; maxH: number } | null>(null);

  /** Place a dropdown fully inside the viewport: under its button, clamped to both edges, height-capped. */
  const place = useCallback((label: string | null) => {
    const btn = label ? btnRefs.current[label] : null;
    if (!btn) { setMenuPos(null); return; }
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const r = btn.getBoundingClientRect();
    const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? r.bottom;
    const width = Math.min(340, vw - 24);
    const left = Math.min(Math.max(12, r.left), vw - width - 12);
    const top = Math.max(r.bottom, headerBottom) + 8;
    setMenuPos({ left, top, width, maxH: Math.max(160, vh - top - 16) });
  }, []);
  const toggle = (label: string) => { const next = openGroup === label ? null : label; setOpenGroup(next); place(next); };
  useEffect(() => {
    if (!openGroup) return;
    const onResize = () => place(openGroup);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [openGroup, place]);

  // Prefetch every navigation route in the background so menu clicks open instantly — one route
  // per idle period (not all at once), so the work never forms a long task on slow phones.
  useEffect(() => {
    const queue = NAV.flatMap((g) => (g.href ? [g.href] : g.links!.map((l) => l.href)));
    const w = window as Window & { requestIdleCallback?: (cb: (d: { timeRemaining: () => number }) => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let tid: number | undefined, iid: number | undefined;
    const step = (d?: { timeRemaining: () => number }) => {
      const h = queue.shift();
      if (h) router.prefetch(h);
      if (queue.length) schedule(d && d.timeRemaining() > 25 ? 0 : 400);
    };
    const schedule = (delay: number) => {
      tid = window.setTimeout(() => { if (w.requestIdleCallback) iid = w.requestIdleCallback(step, { timeout: 4000 }); else tid = window.setTimeout(step, 50); }, delay);
    };
    schedule(2500); // start after first paint and the opening's first beats
    return () => { queue.length = 0; clearTimeout(tid); if (iid !== undefined) w.cancelIdleCallback?.(iid); };
  }, [router]);
  const warm = (label: string) => NAV.find((g) => g.label === label)?.links?.forEach((l) => router.prefetch(l.href));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch((s) => !s); }
      if (e.key === "Escape") setOpenGroup(null);
    };
    const onClick = (e: MouseEvent) => { if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenGroup(null); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("keydown", onKey); document.removeEventListener("click", onClick); };
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close menus on route change
    setOpenGroup(null); setMobile(false);
    if (firstRoute.current) { firstRoute.current = false; return; }
    play("nav");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const isActive = (href?: string, links?: { href: string }[]) =>
    href ? (href === "/" ? pathname === "/" : pathname.startsWith(href)) : !!links?.some((l) => pathname.startsWith(l.href));

  return (
    <>
      <a href="#main" className="sr-only z-[200] rounded-md bg-cyan px-4 py-2 text-void focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <header ref={headerRef} className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled || mobile ? "border-b border-line bg-void/80 backdrop-blur-xl" : "border-b border-transparent"}`}>
        <div className="shell flex h-16 items-center gap-4 lg:h-[72px]">
          <Link href="/" aria-label="InteractUp home" className="shrink-0"><Logo /></Link>

          <nav ref={navRef} aria-label="Main" className="ml-2 hidden min-w-0 items-center gap-0.5 xl:ml-4 xl:flex">
            {NAV.map((g) =>
              g.href ? (
                <Link key={g.label} href={g.href} className={`nav-node rounded-full px-2.5 py-2 text-[0.78rem] font-medium uppercase tracking-[0.1em] xl:px-3.5 transition-colors ${isActive(g.href) ? "text-star" : "text-slate hover:text-star"}`} aria-current={isActive(g.href) ? "page" : undefined}>
                  {g.label}
                </Link>
              ) : (
                <div key={g.label} className="relative">
                  <button
                    ref={(el) => { btnRefs.current[g.label] = el; }}
                    className={`nav-node ${isActive(undefined, g.links) ? "is-active" : ""} flex items-center gap-1 rounded-full px-2.5 py-2 text-[0.78rem] font-medium uppercase tracking-[0.1em] xl:px-3.5 transition-colors ${isActive(undefined, g.links) || openGroup === g.label ? "text-star" : "text-slate hover:text-star"}`}
                    aria-expanded={openGroup === g.label}
                    aria-haspopup="true"
                    onClick={() => toggle(g.label)}
                    onPointerEnter={() => warm(g.label)}
                    onFocus={() => warm(g.label)}
                  >
                    {g.label}
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openGroup === g.label ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                  {openGroup === g.label && menuPos && (
                    <div
                      data-menu
                      className="menu-path fixed z-[60] overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-[#0B1124]/95 p-2 shadow-2xl shadow-black/70 backdrop-blur-xl [animation:menu-in_.18s_ease-out_both]"
                      style={{ left: menuPos.left, top: menuPos.top, width: menuPos.width, maxHeight: menuPos.maxH }}
                    >
                      {g.links!.map((l) => (
                        <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined} className={`block rounded-xl px-4 py-3 transition-colors hover:bg-cosmic/35 ${pathname.startsWith(l.href) ? "bg-cosmic/25" : ""}`}>
                          <span className="block font-display text-[0.98rem] font-medium">{l.label}</span>
                          <span className="block text-sm text-slate">{l.desc}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <button onClick={() => setSearch(true)} className="flex items-center gap-2 rounded-full border border-line px-3 py-2 text-sm text-slate hover:border-cyan hover:text-star" aria-label="Search (Ctrl or Cmd + K)">
              <Search className="h-4 w-4" aria-hidden />
              <kbd className="hidden rounded border border-line px-1.5 font-mono text-[10px] 2xl:inline">⌘K</kbd>
            </button>
            <SoundMenu />
            <Link href="/member" className="hidden rounded-full border border-line p-2 text-slate hover:text-star sm:block" aria-label="Member portal">
              <UserRound className="h-4 w-4" />
            </Link>
            <Link href="/connect" className="btn btn-primary ml-1 hidden !px-4 !py-2 !text-sm md:inline-flex">Join free</Link>
            <button className="rounded-full border border-line p-2 xl:hidden" onClick={() => setMobile((m) => !m)} aria-expanded={mobile} aria-controls="mobile-nav" aria-label={mobile ? "Close menu" : "Open menu"}>
              {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobile && (
          <nav id="mobile-nav" aria-label="Mobile" className="max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain lg:max-h-[calc(100dvh-72px)] border-t border-line bg-void px-5 pb-10 pt-4 sm:px-8 xl:hidden">
            {NAV.map((g) =>
              g.href ? (
                <Link key={g.label} href={g.href} className="block border-b border-line py-4 font-display text-2xl">{g.label}</Link>
              ) : (
                <div key={g.label} className="border-b border-line py-4">
                  <div className="eyebrow mb-2">{g.label}</div>
                  <div className="grid grid-cols-1 gap-1">
                    {g.links!.map((l) => (
                      <Link key={l.href} href={l.href} className="flex min-h-12 items-center justify-between rounded-xl px-1 py-2">
                        <span className="font-display text-lg">{l.label}</span>
                        <span className="text-xs text-slate">{l.desc}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ),
            )}
            <div className="mt-6 flex gap-3">
              <Link href="/connect" className="btn btn-primary flex-1 justify-center">Join free</Link>
              <Link href="/member" className="btn btn-ghost">Member</Link>
            </div>
          </nav>
        )}
      </header>
      <SearchPalette open={search} onClose={() => setSearch(false)} />
    </>
  );
}
