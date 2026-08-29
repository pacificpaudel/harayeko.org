export default function Field({
  label,
  labelNe,
  required,
  hint,
  hintNe,
  children,
}: {
  label: string;
  labelNe?: string;
  required?: boolean;
  hint?: string;
  hintNe?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span>
        {label}
        {labelNe && <span className="font-normal text-[var(--muted)]"> / {labelNe}</span>}{" "}
        {required && <span className="text-[var(--status-deceased-fg)]">*</span>}
      </span>
      {children}
      {(hint || hintNe) && (
        <span className="text-xs font-normal text-[var(--muted)]">
          {hint}
          {hint && hintNe && " / "}
          {hintNe}
        </span>
      )}
    </label>
  );
}
