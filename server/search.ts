// General search endpoint for the bot and other JSON consumers: POST /api/search over the
// site's live index, with the same ranker and filters as the site palette and MCP.
import type { Searcher } from '../src/app/search/rank';
import type { IndexEntry } from '../src/app/search/types';
import { groupOf, SEARCH_GROUPS, type SearchFilter, type SearchGroup } from '../src/app/search/groups';
import { snippet } from '../src/app/search/text';
import { SITE } from '../src/app/site';
import { builtIndex, liveSearcher, type SearchSources } from './searchIndex';

export const HELP_URL = `${SITE}/guide/help`;
const MAX_BODY = 2048;
const MAX_QUERY = 500;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const TEXT_MAX = 1000;

export interface SearchResult {
  path: string;
  title: string;
  kind: SearchGroup;
  section: string;
  crumb: string;
  caption: string | null;
  text: string;
  snippet: string;
  url: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  helpUrl: string;
}

export const normalizeQuery = (query: string) => query.trim().replace(/\s+/g, ' ').slice(0, MAX_QUERY);
export { MAX_QUERY };

export function searchApi(
  searcher: Searcher,
  query: string,
  opts: { limit?: number; kinds?: readonly SearchGroup[]; sections?: readonly string[] } = {},
): SearchResult[] {
  const q = normalizeQuery(query);
  if (!q) return [];
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const filter: SearchFilter = { groups: opts.kinds, sections: opts.sections };
  const hits = searcher.search(`${q} `, limit, { spread: false, filter });
  return hits.map(({ entry, terms }) => resultFor(entry, terms));
}

export function resultFor(entry: IndexEntry, terms: string[]): SearchResult {
  return {
    path: entry.path,
    title: entry.title,
    kind: groupOf(entry),
    section: entry.section,
    crumb: entry.crumb,
    caption: entry.caption ?? null,
    text: entry.text.slice(0, TEXT_MAX),
    snippet: snippet(entry, terms),
    url: /^https?:\/\//.test(entry.path) ? entry.path : SITE + entry.path,
  };
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

// Read only up to the cap, whatever the length header says.
export async function readCapped(req: Request): Promise<Uint8Array | null> {
  if (!req.body) return new Uint8Array();
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function parseList<T extends string>(raw: unknown, allowed: readonly string[], name: string): T[] | string {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.some((v) => typeof v !== 'string')) return `${name} must be an array of strings`;
  if (raw.length === 0) return `${name} must list at least one value`;
  const bad = raw.find((v) => !allowed.includes(v));
  if (bad !== undefined) return `${name} has an unknown value "${bad}"`;
  return raw as T[];
}

export async function handleSearchApi(
  req: Request,
  dir: string,
  sources?: SearchSources,
): Promise<Response | null> {
  if (new URL(req.url).pathname !== '/api/search') return null;
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, { allow: 'POST' });
  const bytes = await readCapped(req);
  if (bytes === null) return json({ error: 'Body too large.' }, 413);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return json({ error: 'Invalid JSON.' }, 400);
  }
  if (!isRecord(body)) return json({ error: 'Body must be a JSON object.' }, 400);
  if (body.query !== undefined && typeof body.query !== 'string') return json({ error: 'query must be a string.' }, 400);
  const rawQuery = typeof body.query === 'string' ? body.query : '';
  if (rawQuery.length > MAX_QUERY) return json({ error: `query must be at most ${MAX_QUERY} characters.` }, 400);
  const kinds = parseList<SearchGroup>(body.kinds, SEARCH_GROUPS, 'kinds');
  if (typeof kinds === 'string') return json({ error: `${kinds}.` }, 400);
  let limit = DEFAULT_LIMIT;
  if (body.limit !== undefined) {
    if (typeof body.limit !== 'number' || !Number.isInteger(body.limit) || body.limit < 1 || body.limit > MAX_LIMIT) {
      return json({ error: `limit must be an integer from 1 to ${MAX_LIMIT}.` }, 400);
    }
    limit = body.limit;
  }
  const query = normalizeQuery(rawQuery);
  const base = builtIndex(dir);
  let sections: string[] = [];
  if (body.sections !== undefined) {
    if (!base) {
      return json({ error: 'The search index is built with the site: run bun run build:full.', results: [], helpUrl: HELP_URL }, 503);
    }
    const allowedSections = [...new Set(base.entries.map((e) => e.section))].sort();
    const parsed = parseList<string>(body.sections, allowedSections, 'sections');
    if (typeof parsed === 'string') return json({ error: `${parsed}.` }, 400);
    sections = parsed;
  }
  if (!query) return json({ query: '', results: [], helpUrl: HELP_URL } satisfies SearchResponse);
  if (!base) {
    return json({ error: 'The search index is built with the site: run bun run build:full.', results: [], helpUrl: HELP_URL }, 503);
  }
  const searcher = await (sources ? liveSearcher(dir, sources) : liveSearcher(dir));
  if (!searcher) {
    return json({ error: 'The search index is built with the site: run bun run build:full.', results: [], helpUrl: HELP_URL }, 503);
  }
  const results = searchApi(searcher, query, {
    limit,
    kinds: kinds.length ? kinds : undefined,
    sections: sections.length ? sections : undefined,
  });
  return json({ query, results, helpUrl: HELP_URL } satisfies SearchResponse);
}
