/**
 * Hand-picked work for the home page. The note is why a stranger should open
 * this one, not a second summary: the card still prints the project's own
 * summary and measured figures from lib/site.ts. Two picks from each thread,
 * so the home page points into every part of the work.
 */
export const SELECTED_WORK: { slug: string; note: string }[] = [
  {
    slug: "switchboard",
    note:
      "One MCP front door that shows an agent five tools instead of hundreds, trims results before they reach the model, and holds every write for a tap on a phone.",
  },
  {
    slug: "periscope",
    note:
      "A browser an agent drives over MCP while you watch the same session live, take over at a login or captcha, and hand back without exposing the password field.",
  },
  {
    slug: "nytka",
    note:
      "A server and an Android app that keep an Omi pendant's audio, transcripts and summaries on your own machine instead of the vendor's cloud.",
  },
  {
    slug: "recipes",
    note:
      "A one-process cooking journal with versioned entries, search by words or meaning, an MCP endpoint, and a phone shell that saves through the same code path.",
  },
  {
    slug: "brickyard",
    note:
      "Parses a repository into a local SQLite index of its functions and types, so you or an agent can check whether the thing already exists before writing it.",
  },
  {
    slug: "switchknife",
    note:
      "Twelve small .NET 10 libraries for services that run unwatched: a durable step journal, bi-temporal facts, SafeFetch, migrations and test helpers.",
  },
];
