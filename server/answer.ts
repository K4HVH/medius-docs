import type { IndexEntry } from '../src/app/search/types';
import { SYNONYMS } from '../src/app/search/extra';
import { groupOf } from '../src/app/search/groups';
import { createSearcher, type Searcher } from '../src/app/search/rank';
import { COMMON, parseQuery, slips, stem, tokenize } from '../src/app/search/text';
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
const KEYWORD_TEXT_LIMIT = 500;
const RATE_WINDOW_MS = 60_000;
const LIMITS = { perAddress: 60, total: 600, addresses: 10_000 };
const MAX_IN_FLIGHT = 2;
const KEYWORD_CONFIRM_SCORE = 300;
const KEYWORD_OVERRIDE_SCORE = 450;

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
  const keywords = (entry.keywords ?? []).join(' ').slice(0, KEYWORD_TEXT_LIMIT);
  return [entry.title, entry.crumb, entry.section, text, keywords].filter(Boolean).join('\n');
}

interface Dictionary {
  freq: Map<string, number>;
  stems: Set<string>;
  words: string[];
}

interface Context {
  dict: Dictionary;
  help: IndexEntry[];
  passages: string[];
  searcher: Searcher;
}

const contexts = new WeakMap<readonly IndexEntry[], Context>();

function context(entries: readonly IndexEntry[]): Context {
  let c = contexts.get(entries);
  if (!c) {
    const freq = new Map<string, number>();
    for (const e of entries) {
      const source = [e.title, e.caption ?? '', e.crumb, e.section, e.text, ...(e.keywords ?? [])].join(' ');
      for (const t of tokenize(source)) {
        for (const w of [t.whole, ...t.parts.map((p) => p.w)]) freq.set(w, (freq.get(w) ?? 0) + 1);
      }
    }
    const stems = new Set([...freq.keys()].map(stem));
    const dict = { freq, stems, words: [...freq.keys()].filter(slips) };
    const help = entries.filter((e) => groupOf(e) === 'help');
    c = {
      dict,
      help,
      passages: help.map(answerPassage),
      searcher: createSearcher(help, { synonyms: SYNONYMS }),
    };
    contexts.set(entries, c);
  }
  return c;
}

function isAdjacentSwap(a: string, b: string): boolean {
  if (a.length !== b.length || a === b) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i + 1 < a.length && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

function isDuplicateDelete(short: string, long: string): boolean {
  if (long.length !== short.length + 1) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  if (long.slice(i + 1) !== short.slice(i)) return false;
  return (i > 0 && long[i] === long[i - 1]) || (i + 1 < long.length && long[i] === long[i + 1]);
}

function fixWord(word: string, dict: Dictionary): string | null {
  if (dict.freq.has(word) || COMMON.has(word) || dict.stems.has(stem(word)) || !slips(word)) return null;
  let best: string | null = null;
  let bestCount = 1;
  for (const candidate of dict.words) {
    if (!isAdjacentSwap(candidate, word) && !isDuplicateDelete(candidate, word) && !isDuplicateDelete(word, candidate)) continue;
    const count = dict.freq.get(candidate)!;
    if (count > bestCount || (count === bestCount && best !== null && candidate < best)) {
      best = candidate;
      bestCount = count;
    }
  }
  return best;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SYNONYM_RULES = SYNONYMS.flatMap(([canonical, ...others]) =>
  others
    .map((other) => ({
      re: new RegExp(`\\b${escapeRe(other).replace(/\s+/g, '\\s+')}\\b`, 'gi'),
      to: canonical,
    }))
    .sort((a, b) => b.re.source.length - a.re.source.length),
);

function correctQuery(query: string, dict: Dictionary): string {
  let out = query;
  for (const t of [...tokenize(query)].reverse()) {
    if (t.parts.length || !/^[a-z]+$/i.test(t.whole)) continue;
    const fixed = fixWord(t.whole, dict);
    if (fixed) out = out.slice(0, t.start) + fixed + out.slice(t.end);
  }
  for (const rule of SYNONYM_RULES) out = out.replace(rule.re, rule.to);
  return out;
}

export async function answerQuery(
  entries: readonly IndexEntry[],
  query: string,
  opts: { limit?: number; threshold?: number; reranker: Reranker },
): Promise<AnswerResponse> {
  const q = normalizeQuery(query);
  if (!q) return { query: '', confident: false, results: [], helpUrl: HELP_URL };
  const ctx = context(entries);
  if (ctx.help.length === 0) return { query: q, confident: false, results: [], helpUrl: HELP_URL };
  const rankQuery = correctQuery(q, ctx.dict);
  const scores = await opts.reranker(rankQuery, ctx.passages);
  if (scores.length !== ctx.help.length || scores.some((s) => !Number.isFinite(s))) {
    throw new Error('The answer model returned an invalid score list.');
  }
  const ranked = ctx.help
    .map((entry, i) => ({ entry, score: scores[i]! }))
    .sort((a, b) => b.score - a.score || a.entry.path.localeCompare(b.entry.path));
  const threshold = opts.threshold ?? ANSWER_THRESHOLD;
  const limit = opts.limit ?? DEFAULT_LIMIT;
  let confident = ranked[0]!.score >= threshold;
  let results = ranked;
  const hit = ctx.searcher.search(`${rankQuery} `, 5, { spread: false })[0];
  if (hit) {
    if (hit.score >= KEYWORD_OVERRIDE_SCORE) {
      const chosen = ranked.find((r) => r.entry.path === hit.entry.path);
      if (chosen) {
        confident = true;
        results = [chosen, ...ranked.filter((r) => r !== chosen)];
      }
    } else if (!confident && hit.entry.path === ranked[0]!.entry.path && hit.score >= KEYWORD_CONFIRM_SCORE) {
      confident = true;
    }
  }
  const terms = parseQuery(rankQuery).words;
  return {
    query: q,
    confident,
    results: results.slice(0, limit).map(({ entry, score }) => ({ ...resultFor(entry, terms), score })),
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
