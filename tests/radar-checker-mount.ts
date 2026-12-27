import * as esbuild from "esbuild";
import type { ReactElement } from "react";

/**
 * The test run has no DOM, so this bundles components/RadarChecker.tsx with
 * stand-ins for the four hooks it uses: state survives between `render` calls
 * and effects run after each one, which is enough to drive its handlers.
 */
const HOOKS = `
  const slots = []; let at = 0; let effects = [];
  export function useState(init) { const k = at++; if (!(k in slots)) slots[k] = init; return [slots[k], (v) => { slots[k] = v; }]; }
  export function useRef(init) { const k = at++; return (slots[k] ??= { current: init }); }
  export function useMemo(make) { return make(); }
  export function useEffect(run) { effects.push(run); }
  export function mount(component) {
    return { render(props) { at = 0; effects = []; const tree = component(props); effects.forEach((run) => run()); return tree; } };
  }
`;

type Any = ReactElement<Record<string, any>>;

export async function mountChecker(): Promise<{ render(props: object): Any }> {
  const { outputFiles } = await esbuild.build({
    stdin: {
      contents: `import Checker from "./components/RadarChecker"; import { mount } from "react"; export default () => mount(Checker);`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: "esm",
    jsx: "automatic",
    // The production JSX runtime stands alone, so the stand-in is the only "react".
    define: { "process.env.NODE_ENV": '"production"' },
    write: false,
    logLevel: "silent",
    plugins: [{
      name: "hooks",
      setup(build) {
        build.onResolve({ filter: /^react$/ }, () => ({ path: "react", namespace: "hooks" }));
        build.onLoad({ filter: /.*/, namespace: "hooks" }, () => ({ contents: HOOKS }));
      },
    }],
  });
  const module = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
  return module.default();
}

/** The first element in a React tree, searched through every prop, that `match` accepts. */
export function findElement(node: unknown, match: (e: Any) => boolean): Any | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, match);
      if (found) return found;
    }
    return undefined;
  }
  if (!node || typeof node !== "object" || !("props" in node)) return undefined;
  const element = node as Any;
  if (match(element)) return element;
  return findElement(Object.values(element.props ?? {}), match);
}

/** Replaces what a page can send data with by recorders; `waymark` keeps what analytics got. */
export function recordNetwork() {
  const calls: string[] = [];
  const tracked: unknown[][] = [];
  const record = (name: string) => function () { calls.push(name); };
  const stubs: Record<string, unknown> = {
    fetch: record("fetch"),
    XMLHttpRequest: record("XMLHttpRequest"),
    WebSocket: record("WebSocket"),
    EventSource: record("EventSource"),
    Image: record("Image"),
    navigator: { sendBeacon: record("sendBeacon") },
    window: { waymark: { track: (...args: unknown[]) => tracked.push(args) } },
  };
  const saved = Object.keys(stubs).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(stubs)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  return {
    calls,
    tracked,
    restore() {
      for (const [key, was] of saved) {
        if (was) Object.defineProperty(globalThis, key, was);
        else delete (globalThis as Record<string, unknown>)[key];
      }
    },
  };
}
