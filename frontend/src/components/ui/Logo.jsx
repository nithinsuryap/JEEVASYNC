// JEEVASYNC mark: two arcs chasing each other (synchronisation) around a centre point (the person).
export function LogoMark({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label="JEEVASYNC logo">
      <defs>
        <linearGradient id="jsGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#jsGrad)" />
      <path d="M12.5 17a8.5 8.5 0 0 1 14.6-3.6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M27.5 23a8.5 8.5 0 0 1-14.6 3.6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
      <path d="M27.4 9.5v4.4h-4.4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.6 30.5v-4.4h4.4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      <circle cx="20" cy="20" r="2.3" fill="#fff" />
    </svg>
  );
}

export default function Logo({ className = "", light = false }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className={`text-lg font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>JEEVASYNC</span>
    </div>
  );
}
