// Support search for the Discord bot's answer screen: POST /api/support/search with a short
// problem description and get back the site search's best matches, with Help answers as full text.
import type { Searcher } from '../src/app/search/rank';
import type { EntryKind } from '../src/app/search/types';
import { snippet } from '../src/app/search/text';
import { SITE } from '../src/app/site';
import { liveSearcher, type SearchSources } from './searchIndex';

export const HELP_URL = `${SITE}/guide/help`;

export interface SupportResult {
  path: string;
  title: string;
  section: string;
  kind: 'help' | Exclude<EntryKind, 'external'>;
  text: string;
  url: string;
}

export interface SupportResponse {
  query: string;
  results: SupportResult[];
  helpUrl: string;
}

const MAX_QUERY = 500;

const normalizeQuery = (query: string) => query.trim().replace(/\s+/g, ' ').slice(0, MAX_QUERY);

// The same ranker as the site search, trimmed for the bot: no other sites, and a Help
// answer's entry text is its answer (its link labels sit on later lines). Each result has
// the address a reader can open. The query is treated as finished, as for the agent search.
export function supportSearch(searcher: Searcher, query: string, limit = 3): SupportResult[] {
  const q = normalizeQuery(query);
  const most = Math.max(1, Math.min(10, Number.isFinite(limit) ? Math.floor(limit) : 3));
  if (!q) return [];
  const hits = searcher
    .search(`${q} `, most + 15, { spread: false })
    .filter((h) => h.entry.kind !== 'external' && h.entry.text.trim() !== '');
  const out: SupportResult[] = [];
  const seen = new Set<string>();
  for (const { entry, terms } of hits) {
    if (out.length >= most) break;
    if (seen.has(entry.path)) continue;
    seen.add(entry.path);
    const help = entry.kind === 'anchor' && entry.path.startsWith('/guide/help#');
    const text = help ? entry.text.split('\n')[0]!.trim() : snippet(entry, terms);
    if (!text) continue;
    out.push({
      path: entry.path,
      title: entry.title,
      section: entry.section,
      kind: help ? 'help' : (entry.kind as Exclude<EntryKind, 'external'>),
      text,
      url: SITE + entry.path,
    });
  }
  return out;
}

const MAX_BODY = 2048;

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

// Read only up to the cap, whatever the length header says.
async function readCapped(req: Request): Promise<Uint8Array | null> {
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

export async function handleSupportSearch(
  req: Request,
  dir: string,
  sources?: SearchSources,
): Promise<Response | null> {
  if (new URL(req.url).pathname !== '/api/support/search') return null;
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, { allow: 'POST' });
  const bytes = await readCapped(req);
  if (bytes === null) return json({ error: 'Body too large.' }, 413);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return json({ error: 'Invalid JSON.' }, 400);
  }
  const rawQuery = typeof (body as { query?: unknown })?.query === 'string' ? (body as { query: string }).query : '';
  const query = normalizeQuery(rawQuery);
  if (!query) return json({ query: '', results: [], helpUrl: HELP_URL } satisfies SupportResponse);
  const searcher = await (sources ? liveSearcher(dir, sources) : liveSearcher(dir));
  if (!searcher) {
    return json(
      { error: 'The search index is built with the site: run bun run build:full.', results: [], helpUrl: HELP_URL },
      503,
    );
  }
  const limitRaw = (body as { limit?: unknown })?.limit;
  const limit = typeof limitRaw === 'number' ? limitRaw : 3;
  const response: SupportResponse = {
    query,
    results: supportSearch(searcher, query, limit),
    helpUrl: HELP_URL,
  };
  return json(response);
}
