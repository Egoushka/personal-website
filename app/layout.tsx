import type { Metadata, Viewport } from "next";
import { Inter, Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { site, feedTypes, isPrelive } from "@/lib/site";
import { WAYMARK_REMEMBER } from "@/lib/waymark";
import { FLYING_LOADER } from "@/lib/flying";
import "./globals.css";

// Downloaded and self-hosted at build time — no request to Google from the
// browser, and no render-blocking cross-origin stylesheet on the critical path.
//
// Inter reads everything. It also set every heading, and one grotesk doing all
// three jobs is why the site read as one long undifferentiated column: the
// only thing separating a title from a paragraph was eight points of size.
const prose = Inter({
  // Preload Latin only: every name on the site, "Hrabovskyi" included, is
  // Latin script. The Cyrillic face is still declared and loads through its
  // unicode-range only on a page that prints a Cyrillic character.
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-inter",
});

// Titles only.
//
// A second grotesk rather than a serif. Bricolage is a display grotesk with
// actual opinions — flat-sided bowls, a tight double-storey g, terminals cut
// at angles Inter would never allow — so at 28px and up it does not read as
// Inter-but-bigger, which is the entire job.
//
// Variable, so `weight` is omitted. No Cyrillic subset: anything outside latin
// falls through to the stack under `--font-display` in globals.css.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-bricolage",
});

// Figures, paths, hashes and code. Self-hosted so the loud figures read the
// same on Linux and Windows as they do on a Mac, where the system mono is SF Mono.
const mono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.role}`,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  // Feeds only. Anything here is inherited by every page that sets none, so a
  // canonical here would make each 404 a copy of the home page. Canonicals
  // and cards are per page, from pageMetadata() in lib/metadata.ts.
  alternates: { types: feedTypes },
  // robots.txt is a request a crawler may ignore for a page it reached by link;
  // this is the one that binds. Absent entirely on a production build.
  ...(isPrelive ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = {
  // --paper, both themes. Keep these two in step with globals.css.
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0B0D" },
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
  ],
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The pre-paint script below sets `data-theme` before React hydrates, so
    // the attribute legitimately differs from the server's HTML.
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${prose.variable} ${display.variable} ${mono.variable}`}
    >
      <body>
        {/*
          Runs before anything paints, so a reader who chose a theme never sees
          the other one first. It is inline and un-deferred on purpose: a
          request for this would be a request that has to finish before the
          first frame, which is the flash it exists to prevent.

          Everything it can throw is caught. Blocked storage means no stored
          choice, which is the same as never having made one, and the media
          query in globals.css takes over.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}",
          }}
        />
        <a className="skip-link" href="#main" data-pagefind-ignore>Skip to content</a>
        {children}
        {/*
          WebMCP: loads the tool registrar only where the browser exposes
          `modelContext` (document is canonical, navigator the older entry), after
          the page has loaded. Nothing renders; without it the site is complete.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){if(document.modelContext||navigator.modelContext)addEventListener('load',function(){import('/webmcp.js')})})()",
          }}
        />
        {/*
          A hidden toy: five quick theme-toggle clicks load /flying.js, which lets
          the page's blocks be dragged around. Until then this is one click
          listener and nothing is fetched. See lib/flying.ts.
        */}
        <script dangerouslySetInnerHTML={{ __html: FLYING_LOADER }} />
        {/*
          Waymark, self-hosted and served first-party on this origin: /track.js and
          /api/track are routed to the Waymark stack by the edge. Keeping the
          tracker first-party leaves ad-blocker domain lists nothing to match and
          lets the CSP stay at script-src 'self'. The script tracks pageviews
          and delegated events, drops frames and /waymark-off/ browsers, and
          sends nothing from either.
        */}
        <script defer src="/track.js" />
        {/*
          Introduces a remembered visitor (the opt-in visitor-id cookie) to
          Waymark on every page so their visits join across days and networks.
          Nothing runs without the cookie.
        */}
        <script dangerouslySetInnerHTML={{ __html: WAYMARK_REMEMBER }} />
      </body>
    </html>
  );
}
