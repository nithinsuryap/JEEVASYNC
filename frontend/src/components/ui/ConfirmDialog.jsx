import { useEffect, useId } from "react";
import Button from "./Button";

export default function ConfirmDialog({
  open, title, description, confirmLabel = "Confirm", danger = false, loading = false,
  onConfirm, onCancel, children,
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && !loading && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-navy/60" onClick={() => !loading && onCancel()} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId}
        className="animate-fade-up relative w-full max-w-md rounded-2xl bg-surface p-6 shadow-card ring-1 ring-line">
        <h2 id={titleId} className="text-lg font-semibold text-ink">{title}</h2>
        {description && <p className="mt-2 text-sm text-muted">{description}</p>}
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
