import Card from "./Card";
import Skeleton from "./Skeleton";

// `value` null/undefined = module not built yet -> honest "Not available yet", never a fake number.
export default function StatCard({ label, value, icon: Icon, hint, loading = false }) {
  const unavailable = value === null || value === undefined;
  return (
    <Card>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        {Icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-8 w-24" />
      ) : unavailable ? (
        <>
          <p className="mt-3 text-2xl font-bold tracking-tight text-muted">—</p>
          <p className="mt-1 text-xs text-muted">Not available yet</p>
        </>
      ) : (
        <>
          <p className="mt-3 text-2xl font-bold tracking-tight text-ink">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </>
      )}
    </Card>
  );
}
