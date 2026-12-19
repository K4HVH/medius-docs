import type { IndexEntry } from '../src/app/search/types';
import { groupOf } from '../src/app/search/groups';
import { parseQuery } from '../src/app/search/text';
import { clientOf, sameSite } from './client';
import { loadReranker, type Reranker } from './crossEncoder';
import { builtIndex } from './searchIndex';
import {
  HELP_URL,
  isRecord,
  json,
  MAX_QUERY,
  normalizeQuery,
  readCapped,
  resultFor,
  type SearchResult,
} from './search';

const MAX_BODY = 2048;
const DEFAULT_LIMIT = 3;
const MAX_LIMIT = 10;
const TEXT_LIMIT = 500;
const RATE_WINDOW_MS = 60_000;
const LIMITS = { perAddress: 60, total: 600, addresses: 10_000 };
const MAX_IN_FLIGHT = 2;

export const ANSWER_THRESHOLD = 4.8;

let now = () => Date.now();
let limits = LIMITS;
let inFlight = 0;
const seen = new Map<string, { start: number; n: number }>();
let all = { start: 0, n: 0 };

export function resetAnswerRateForTests(o: { now?: () => number; limits?: Partial<typeof LIMITS> } = {}): void {
  now = o.now ?? (() => Date.now());
  limits = { ...LIMITS, ...o.limits };
  inFlight = 0;
  seen.clear();
  all = { start: 0, n: 0 };
}

function allowed(ip: string): boolean {
  const t = now();
  if (t - all.start >= RATE_WINDOW_MS) all = { start: t, n: 0 };
  const key = clientOf(ip);
  const s = seen.get(key);
  if (s && t - s.start < RATE_WINDOW_MS) {
    if (s.n >= limits.perAddress) return false;
  } else if (!s && seen.size >= limits.addresses) {
    return false;
  }
  if (all.n >= limits.total) return false;
  all.n++;
  if (s && t - s.start < RATE_WINDOW_MS) s.n++;
  else {
    const entry = { start: t, n: 1 };
    seen.set(key, entry);
    setTimeout(() => seen.get(key) === entry && seen.delete(key), RATE_WINDOW_MS).unref();
  }
  return true;
}

export interface AnswerResult extends SearchResult {
  score: number;
}

export interface AnswerResponse {
  query: string;
  confident: boolean;
  results: AnswerResult[];
  helpUrl: string;
}

export function answerPassage(entry: IndexEntry): string {
  const text = entry.text.replace(/\n/g, ' ').slice(0, TEXT_LIMIT);
  return [entry.title, entry.crumb, entry.section, text, (entry.keywords ?? []).join(' ')].filter(Boolean).join('\n');
}

export async function answerQuery(
  entries: readonly IndexEntry[],
  query: string,
  opts: { limit?: number; threshold?: number; reranker: Reranker },
): Promise<AnswerResponse> {
  const q = normalizeQuery(query);
  if (!q) return { query: '', confident: false, results: [], helpUrl: HELP_URL };
  const help = entries.filter((e) => groupOf(e) === 'help');
  if (help.length === 0) return { query: q, confident: false, results: [], helpUrl: HELP_URL };
  const scores = await opts.reranker(q, help.map(answerPassage));
  if (scores.length !== help.length || scores.some((s) => !Number.isFinite(s))) {
    throw new Error('The answer model returned an invalid score list.');
  }
  const ranked = help
    .map((entry, i) => ({ entry, score: scores[i]! }))
    .sort((a, b) => b.score - a.score || a.entry.path.localeCompare(b.entry.path));
  const threshold = opts.threshold ?? ANSWER_THRESHOLD;
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const terms = parseQuery(q).words;
  return {
    query: q,
    confident: ranked[0]!.score >= threshold,
    results: ranked.slice(0, limit).map(({ entry, score }) => ({ ...resultFor(entry, terms), score })),
    helpUrl: HELP_URL,
  };
}

export async function handleAnswerApi(
  req: Request,
  dir: string,
  opts: { reranker?: Reranker; threshold?: number; clientIp?: string } = {},
): Promise<Response | null> {
  if (new URL(req.url).pathname !== '/api/answer') return null;
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, { allow: 'POST' });
  if (!sameSite(req)) return json({ error: 'Not from this site.' }, 403);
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
  let limit = DEFAULT_LIMIT;
  if (body.limit !== undefined) {
    if (typeof body.limit !== 'number' || !Number.isInteger(body.limit) || body.limit < 1 || body.limit > MAX_LIMIT) {
      return json({ error: `limit must be an integer from 1 to ${MAX_LIMIT}.` }, 400);
    }
    limit = body.limit;
  }
  const query = normalizeQuery(rawQuery);
  if (!query) return json({ query: '', confident: false, results: [], helpUrl: HELP_URL } satisfies AnswerResponse);
  const base = builtIndex(dir);
  if (!base) {
    return json({ error: 'The search index is built with the site: run bun run build:full.', results: [], helpUrl: HELP_URL }, 503);
  }
  if (inFlight >= MAX_IN_FLIGHT) {
    return json({ error: 'Too many queries in flight.' }, 429, { 'retry-after': '5' });
  }
  if (!allowed(req.headers.get('cf-connecting-ip') ?? opts.clientIp ?? 'unknown')) {
    return json({ error: 'Too many queries.' }, 429, { 'retry-after': '60' });
  }
  inFlight++;
  try {
    const response = await answerQuery(base.entries, query, {
      limit,
      threshold: opts.threshold,
      reranker: opts.reranker ?? (await loadReranker()),
    });
    return json(response);
  } catch {
    return json({ error: 'The answer model is unavailable.', results: [], helpUrl: HELP_URL }, 503);
  } finally {
    inFlight--;
  }
}
