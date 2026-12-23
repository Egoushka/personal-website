import { Glyph, STATUS_WORD, type Status } from "@/components/thing/StatusGlyph";

/**
 * Where a thing stands, as the site's one status pill: the state's shape and its
 * word in a bordered chip 26px tall. The bench uses the bare shape and word, since
 * a pill on each of its rows would crowd them. Plain class strings, not `cn()` or
 * `badgeVariants`: the projects filter renders this in the browser, and those would
 * ship tailwind-merge and cva to every visitor for one badge.
 */
export default function StatusBadge({ status, className = "" }: { status: Status; className?: string }) {
  return (
    <span
      className={`inline-flex h-6.5 w-fit shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-foreground ${className}`}
    >
      <Glyph status={status} />
      {STATUS_WORD[status]}
    </span>
  );
}
