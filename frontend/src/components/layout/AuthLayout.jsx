import { CalendarClock, FileText, Wallet, ShieldCheck } from "lucide-react";
import Logo from "../ui/Logo";

const highlights = [
  { icon: FileText, text: "Documents that remind you before they expire" },
  { icon: Wallet, text: "Bills, subscriptions and spending in one place" },
  { icon: CalendarClock, text: "Deadlines and tasks that never slip" },
];

// Split-screen layout shared by the login and registration pages.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel (desktop only) */}
      <aside className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-60" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="glowA" cx="80%" cy="15%" r="55%">
              <stop offset="0" stopColor="#6366f1" stopOpacity="0.55" />
              <stop offset="1" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="glowB" cx="10%" cy="95%" r="55%">
              <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.4" />
              <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="600" height="800" fill="url(#glowA)" />
          <rect width="600" height="800" fill="url(#glowB)" />
          <g stroke="#a5b4fc" strokeOpacity="0.25" strokeWidth="1.2" fill="none">
            <path d="M90 560 L230 430 L380 500 L520 340" />
            <path d="M230 430 L260 280 L420 200" />
            <path d="M380 500 L440 650" />
            <path d="M260 280 L120 220" />
          </g>
          <g fill="#c7d2fe">
            <circle cx="90" cy="560" r="5" fillOpacity="0.6" />
            <circle cx="230" cy="430" r="7" />
            <circle cx="380" cy="500" r="5" fillOpacity="0.7" />
            <circle cx="520" cy="340" r="6" fillOpacity="0.8" />
            <circle cx="260" cy="280" r="5" fillOpacity="0.6" />
            <circle cx="420" cy="200" r="7" />
            <circle cx="440" cy="650" r="4" fillOpacity="0.5" />
            <circle cx="120" cy="220" r="4" fillOpacity="0.5" />
          </g>
        </svg>

        <Logo light className="relative" />

        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Your Life.
            <br />
            Perfectly Connected.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-indigo-100/80">
            Upload a document and JEEVASYNC turns it into reminders, tasks and insights, so nothing important is ever missed.
          </p>
          <ul className="mt-8 space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-indigo-50/90">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-indigo-100/60">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Your documents stay on your own server. Nothing is sent to third parties.
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="animate-fade-up w-full max-w-md">
          <Logo className="mb-8 lg:hidden" />
          <h2 className="text-2xl font-bold tracking-tight text-ink">{title}</h2>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-center text-sm text-muted">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
