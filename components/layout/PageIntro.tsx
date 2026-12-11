import type { ReactNode } from "react";
import { Decode } from "@/components/fx/Decode";

/**
 * Page opening block. Variants give each route its own composition rather than one
 * repeated hero: "split" (title left, aside right), "stacked" (huge editorial title),
 * "centered" (for tool pages).
 */
export function PageIntro({
  eyebrow,
  title,
  lede,
  aside,
  variant = "split",
  accent = "cyan",
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lede?: ReactNode;
  aside?: ReactNode;
  variant?: "split" | "stacked" | "centered";
  accent?: "cyan" | "violet" | "solar" | "blue";
  children?: ReactNode;
}) {
  const glow = {
    cyan: "from-cyan/25",
    violet: "from-violet/30",
    solar: "from-solar/25",
    blue: "from-[#4F8BFF]/30",
  }[accent];
  return (
    <section className="relative isolate overflow-hidden pt-32 pb-14 lg:pt-40 lg:pb-20">
      <div className={`absolute -top-40 left-1/2 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-radial bg-[radial-gradient(closest-side,var(--tw-gradient-from),transparent)] ${glow} opacity-60 blur-2xl`} />
      <div className="grid-texture absolute inset-0 -z-10 opacity-50" />
      <div className="shell">
        {variant === "split" && (
          <div className="grid items-end gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <Decode as="p" className="eyebrow rise" text={eyebrow} />
              <h1 className="rise mt-5 font-display text-[clamp(2.6rem,6.2vw,5.4rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-balance" style={{ animationDelay: ".03s" }}>{title}</h1>
              {lede && <p className="rise mt-6 max-w-2xl text-lg text-star/75 text-pretty" style={{ animationDelay: ".06s" }}>{lede}</p>}
              {children && <div className="rise mt-8" style={{ animationDelay: ".09s" }}>{children}</div>}
            </div>
            {aside && <div className="rise" style={{ animationDelay: ".1s" }}>{aside}</div>}
          </div>
        )}
        {variant === "stacked" && (
          <div>
            <Decode as="p" className="eyebrow rise" text={eyebrow} />
            <h1 className="rise mt-5 font-[family-name:var(--font-editorial)] text-[clamp(3rem,10vw,9rem)] font-bold leading-[0.88] tracking-[-0.04em]" style={{ animationDelay: ".03s" }}>{title}</h1>
            <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
              <div />
              <div>
                {lede && <p className="rise text-xl text-star/80 text-pretty" style={{ animationDelay: ".06s" }}>{lede}</p>}
                {children && <div className="rise mt-8" style={{ animationDelay: ".09s" }}>{children}</div>}
              </div>
            </div>
          </div>
        )}
        {variant === "centered" && (
          <div className="mx-auto max-w-3xl text-center">
            <Decode as="p" className="eyebrow rise" text={eyebrow} />
            <h1 className="rise mt-5 font-display text-[clamp(2.5rem,6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-balance" style={{ animationDelay: ".03s" }}>{title}</h1>
            {lede && <p className="rise mx-auto mt-6 max-w-2xl text-lg text-star/75 text-pretty" style={{ animationDelay: ".06s" }}>{lede}</p>}
            {children && <div className="rise mt-8" style={{ animationDelay: ".09s" }}>{children}</div>}
          </div>
        )}
      </div>
    </section>
  );
}
