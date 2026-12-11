import Link from "next/link";
import { NAV } from "@/data/navigation";
import { OFFICIAL } from "@/data/links";
import { Logo } from "@/components/navigation/Logo";

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-line bg-midnight/40">
      <div className="shell grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-pretty text-slate">
            Every person is a node. Every interaction creates a connection. Every connection creates an opportunity.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="btn btn-cyan !py-2 !text-sm" href={OFFICIAL.whatsappCommunity} target="_blank" rel="noopener noreferrer">Join official WhatsApp</a>
            <a className="btn btn-ghost !py-2 !text-sm" href={OFFICIAL.whatsappContact} target="_blank" rel="noopener noreferrer">Chat {OFFICIAL.whatsappNumberDisplay}</a>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {NAV.filter((g) => g.links).map((g) => (
            <div key={g.label}>
              <div className="eyebrow mb-4 !text-slate">{g.label}</div>
              <ul className="space-y-2.5">
                {g.links!.map((l) => (
                  <li key={l.href}><Link className="text-sm text-star/80 hover:text-cyan" href={l.href}>{l.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <div className="eyebrow mb-4 !text-slate">Organisation</div>
            <ul className="space-y-2.5 text-sm">
              <li><Link className="text-star/80 hover:text-cyan" href="/about">About InteractUp</Link></li>
              <li><Link className="text-star/80 hover:text-cyan" href="/member">Member portal</Link></li>
              <li><a className="text-star/80 hover:text-cyan" href={OFFICIAL.site} target="_blank" rel="noopener noreferrer">Current official site ↗</a></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="shell flex flex-col gap-2 py-6 font-mono text-[11px] text-slate sm:flex-row sm:justify-between">
          <span>© 2026 InteractUp Community. A free student community.</span>
          <span>NEXUS redesign · demo content is labelled wherever it appears</span>
        </div>
      </div>
    </footer>
  );
}
