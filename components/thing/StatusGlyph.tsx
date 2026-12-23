/**
 * Where a project stands, as a shape: running is a filled circle, building is
 * half filled, paused is a ring. The word beside it carries the meaning, so the
 * shape is hidden from a screen reader. StatusBadge is the pill made of both.
 */
export const STATUS_WORD = { running: "Running", building: "Building", paused: "Paused" } as const;
export type Status = keyof typeof STATUS_WORD;

export function Glyph({ status, className }: { status: Status; className?: string }) {
  return (
    <svg
      viewBox="0 0 10 10"
      width="10"
      height="10"
      aria-hidden="true"
      className={className ? `glyph glyph-${status} ${className}` : `glyph glyph-${status}`}
    >
      <circle cx="5" cy="5" r="4" fill={status === "running" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" />
      {status === "building" && <path d="M5 1a4 4 0 0 0 0 8z" fill="currentColor" />}
    </svg>
  );
}
