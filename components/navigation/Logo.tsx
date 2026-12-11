export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
        <defs>
          <radialGradient id="lg-core" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#FFD4B0" />
            <stop offset="1" stopColor="#FF914D" />
          </radialGradient>
        </defs>
        <g stroke="#38D9F5" strokeWidth="1.3" opacity="0.9">
          <line x1="18" y1="18" x2="6" y2="9" />
          <line x1="18" y1="18" x2="30" y2="8" />
          <line x1="18" y1="18" x2="31" y2="26" />
          <line x1="18" y1="18" x2="8" y2="29" />
          <line x1="6" y1="9" x2="30" y2="8" opacity=".35" />
          <line x1="31" y1="26" x2="8" y2="29" opacity=".35" />
        </g>
        <circle cx="6" cy="9" r="2.4" fill="#38D9F5" />
        <circle cx="30" cy="8" r="2" fill="#895BFF" />
        <circle cx="31" cy="26" r="2.4" fill="#38D9F5" />
        <circle cx="8" cy="29" r="2" fill="#895BFF" />
        <circle cx="18" cy="18" r="4.6" fill="url(#lg-core)" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-[0.14em]">
        INTERACT<span className="text-cyan">UP</span>
      </span>
    </span>
  );
}
