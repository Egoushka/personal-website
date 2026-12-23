import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { rehypeCyrillic, type CyrillicLang } from "@/lib/lang";
import { cn } from "@/lib/utils";

/**
 * An atom's body: a few sentences, set at the size of the row it sits in. Not
 * `Prose`: that brings a post's typography, headings and code figures, and an
 * atom has none of them.
 */
export default function AtomBody({ markdown, cyrillic, className }: { markdown: string; cyrillic?: CyrillicLang; className?: string }) {
  if (!markdown.trim()) return null;
  return (
    <div className={cn("space-y-2 text-note text-pretty text-muted-foreground", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeCyrillic(cyrillic)]}
        components={{
          a: ({ href = "", children }) =>
            href.startsWith("/") ? (
              <Link className="link" prefetch={false} href={href}>
                {children}
              </Link>
            ) : (
              <a className="link" href={href} rel="noopener">
                {children}
              </a>
            ),
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
