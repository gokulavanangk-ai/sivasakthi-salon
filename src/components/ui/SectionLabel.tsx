export type SectionLabelProps = {
  number: string | number;
  label: string;
  tone?: "dark" | "light";
  withDivider?: boolean;
  className?: string;
};

function formatTwoDigit(value: string | number): string {
  const numeric = typeof value === "number" ? value : Number.parseInt(value, 10);
  if (Number.isFinite(numeric) && String(value).trim() === String(numeric)) {
    return String(numeric).padStart(2, "0");
  }
  return String(value).padStart(2, "0");
}

/**
 * Editorial numbered section label (e.g. `01 / The Philosophy`).
 */
export function SectionLabel({
  number,
  label,
  tone = "dark",
  withDivider = false,
  className = "",
}: SectionLabelProps) {
  const textTone = tone === "light" ? "text-background/60" : "text-muted";
  const dividerTone = tone === "light" ? "bg-background/20" : "bg-divider";

  return (
    <div
      className={`inline-flex items-center gap-3 text-[12px] font-medium tracking-[0.22em] uppercase ${textTone} ${className}`}
    >
      <span className="text-accent tabular-nums">{formatTwoDigit(number)}</span>
      {withDivider ? (
        <span className={`h-px w-6 ${dividerTone}`} aria-hidden="true" />
      ) : null}
      <span>{label}</span>
    </div>
  );
}
