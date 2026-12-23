import { projects, type Project } from "./site";

/**
 * Three threads through every project.
 *
 * A visitor landing on 33 projects needs a way in that is not a filter chip.
 * Each project belongs to exactly one thread (a test enforces it), so the
 * overview on /projects/ and the "More in this thread" links on a project page
 * cannot drift from lib/site.ts: a new project without a thread fails the tests.
 */
export type ThreadSlug = "agents" | "personal" | "one-job";

export const THREADS: { slug: ThreadSlug; name: string; blurb: string }[] = [
  {
    slug: "agents",
    name: "Agents with a boundary",
    blurb:
      "Tools about what an AI agent may touch: the tools it can call, the evidence behind an answer, what a person has to approve, and what it may never do.",
  },
  {
    slug: "personal",
    name: "Data on my own box",
    blurb:
      "Search, sleep, audio, memory and a weekly allowance kept on hardware I run, where one query can join what a vendor's cloud never sees.",
  },
  {
    slug: "one-job",
    name: "Small pieces with one job",
    blurb:
      "Libraries and utilities where the scope is the design: validation for 87 countries, a local index of every function, small .NET packages, and experiments that ended when the numbers said so.",
  },
];

/** Which thread each project is in. The order inside a thread is the order of its lane on the bench. */
export const PROJECT_THREAD: Record<string, ThreadSlug> = {
  // Agents with a boundary
  switchboard: "agents",
  periscope: "agents",
  chargehand: "agents",
  "x402-mcp-dotnet": "agents",
  implock: "agents",
  handdesk: "agents",
  tin: "agents",
  "agent-checks": "agents",
  "claude-mods": "agents",
  levelset: "agents",
  ghgate: "agents",
  handrail: "agents",
  // Data on my own box
  nytka: "personal",
  "homelab-gitops": "personal",
  recipes: "personal",
  chronicle: "personal",
  synapse: "personal",
  baseline: "personal",
  "oura-platform": "personal",
  "oura-mcp-app": "personal",
  "devbox-mcp": "personal",
  senses: "personal",
  jarvis: "personal",
  plainsight: "personal",
  subgate: "personal",
  oberih: "personal",
  // Small pieces with one job
  attest: "one-job",
  brickyard: "one-job",
  switchknife: "one-job",
  "agent-skills": "one-job",
  "warp-swiftbar": "one-job",
  trader: "one-job",
  whetstone: "one-job",
};

export function threadOf(slug: string): (typeof THREADS)[number] | undefined {
  const id = PROJECT_THREAD[slug];
  return THREADS.find((t) => t.slug === id);
}

export function threadBySlug(slug: string): (typeof THREADS)[number] | undefined {
  return THREADS.find((t) => t.slug === slug);
}

export function threadHref(slug: ThreadSlug): string {
  return `/projects/threads/${slug}/`;
}

export function projectsInThread(slug: ThreadSlug): Project[] {
  return projects.filter((p) => PROJECT_THREAD[p.slug] === slug);
}

/** The projects beside this one in the same thread, sharing the most topics first. */
export function siblingsOf(project: Project, limit = 4): Project[] {
  const thread = PROJECT_THREAD[project.slug];
  if (!thread) return [];
  const shared = (p: Project) => p.topics.filter((t) => project.topics.includes(t)).length;
  return projectsInThread(thread)
    .filter((p) => p.slug !== project.slug)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, limit);
}
