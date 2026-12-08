import { forwardRef, useId } from "react";

const Select = forwardRef(function Select({ label, error, className = "", children, ...props }, ref) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <select
        id={id}
        ref={ref}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`h-11 w-full rounded-xl border bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2
          ${error ? "border-danger focus:ring-danger/30" : "border-line focus:border-brand focus:ring-brand/30"}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

export default Select;
