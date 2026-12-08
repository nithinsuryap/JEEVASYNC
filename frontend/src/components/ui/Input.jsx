import { forwardRef, useId } from "react";

// Labelled text input with error + hint support. Works with react-hook-form's register().
const Input = forwardRef(function Input(
  { label, error, hint, icon: Icon, rightElement, className = "", ...props },
  ref
) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" aria-hidden="true" />
        )}
        <input
          id={id}
          ref={ref}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={describedBy}
          className={`h-11 w-full rounded-xl border bg-surface text-sm text-ink placeholder:text-muted/70
            transition-shadow focus:outline-none focus:ring-2
            ${Icon ? "pl-10" : "pl-3.5"} ${rightElement ? "pr-11" : "pr-3.5"}
            ${error ? "border-danger focus:ring-danger/30" : "border-line focus:border-brand focus:ring-brand/30"}`}
          {...props}
        />
        {rightElement && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{rightElement}</div>}
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
});

export default Input;
