import { passwordStrength } from "../../lib/validation";

const LABELS = ["", "Weak", "Fair", "Good", "Strong"];
const COLORS = ["bg-line", "bg-danger", "bg-amber-500", "bg-sky-500", "bg-success"];

export default function PasswordStrength({ value }) {
  const score = passwordStrength(value);
  if (!value) return null;

  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i <= score ? COLORS[score] : "bg-line"}`}
          />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">
        Password strength: <span className="font-semibold text-ink">{LABELS[score]}</span>
      </p>
    </div>
  );
}
