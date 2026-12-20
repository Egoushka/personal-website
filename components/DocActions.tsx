import { Copy, FileText, MessageSquareWarning, ArrowUpRight } from "@/components/ui/icons";
import { docActionUrls } from "@/lib/doc-actions";
import type { DocSource } from "@/lib/docs";

const control =
  "inline-flex min-h-7 items-center gap-1.5 rounded-md border border-input px-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

/**
 * Above a docs page: the page as Markdown for whoever is about to paste it into
 * an assistant, and the two ways to hand it to one. Links work without
 * JavaScript; the copy button is the only part that needs it
 * (PostEnhancements) and is hidden when scripting is off.
 */
export function DocActions({ source, href, title, product }: { source: DocSource; href: string; title: string; product: string }) {
  const u = docActionUrls(source, href, title, product);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Use this page with an AI assistant" data-pagefind-ignore>
      <button
        type="button"
        data-copy-md={u.md}
        className={`${control} copy-md`}
        data-umami-event="doc-copy-md"
        data-umami-event-from={href}
      >
        <Copy />
        <span className="copy-md-label">Copy as Markdown</span>
      </button>
      <a href={u.md} className={control} data-umami-event="doc-view-md" data-umami-event-from={href}>
        <FileText /> View as Markdown
      </a>
      <a
        href={u.chatgpt}
        rel="noopener"
        className={control}
        data-umami-event="doc-ask-ai"
        data-umami-event-with="chatgpt"
        data-umami-event-from={href}
      >
        Ask ChatGPT <ArrowUpRight className="size-3.5" />
      </a>
      <a
        href={u.claude}
        rel="noopener"
        className={control}
        data-umami-event="doc-ask-ai"
        data-umami-event-with="claude"
        data-umami-event-from={href}
      >
        Ask Claude <ArrowUpRight className="size-3.5" />
      </a>
      <span className="copy-md-status sr-only" role="status" aria-live="polite" />
    </div>
  );
}

/** Below a docs page: a problem report that already names the page and the commit. */
export function DocReport({ source, href, title, product }: { source: DocSource; href: string; title: string; product: string }) {
  const u = docActionUrls(source, href, title, product);
  return (
    <a
      href={u.issue}
      rel="noopener"
      className="inline-flex min-h-6 items-center gap-1.5 transition-colors hover:text-foreground"
      data-umami-event="doc-report"
      data-umami-event-from={href}
    >
      <MessageSquareWarning className="size-3.5" /> Report a problem with this page
    </a>
  );
}
