export type CommitRow = { repo: string; sha: string; message: string; at: string };
export type ReleaseRow = { repo: string; tag: string; name: string; at: string; url: string };
export type LiveDoc = {
  generated: string;
  feed?: { at: string; rows: CommitRow[]; latest: Record<string, CommitRow> };
  releases?: { at: string; rows: ReleaseRow[] };
  chargehand?: { at: string; prs: number; version: string };
  attest?: { at: string; version: string; downloads: number };
};
export function collectLive(o: { fetchJson: (url: string) => Promise<any>; wanted?: string[]; previous?: unknown; now?: Date; releases?: boolean }): Promise<{ doc: LiveDoc; errors: string[] }>;
export function commitRow(repo: string, c: unknown): CommitRow | null;
export function releaseRow(repo: string, r: unknown): ReleaseRow | null;
export function isNoise(message: string): boolean;
export function publicByPush(repos: unknown[]): any[];
export function feedRows(o: { repos: any[]; wanted: string[]; fetchJson: (url: string) => Promise<any>; rows?: number }): Promise<{ rows: CommitRow[]; byRepo: Record<string, CommitRow> }>;
export function releaseRows(o: { repos: any[]; fetchJson: (url: string) => Promise<any>; rows?: number }): Promise<ReleaseRow[]>;
export function validLive(d: unknown): d is LiveDoc;
export const FEED_ROWS: number;
export const RELEASE_ROWS: number;
