import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handleSupportSearch, HELP_URL, supportSearch } from '../../server/support';
import { createSearcher } from '../../src/app/search/rank';
import type { IndexEntry, SearchIndex } from '../../src/app/search/types';
import type { SearchSources } from '../../server/searchIndex';

const ENTRIES: IndexEntry[] = [
  { path: '/guide/help#logitech', title: 'My Logitech mouse feels delayed, or runs at 125 Hz', kind: 'anchor', section: 'Guide', crumb: 'Help', text: 'Connect the box on the dashboard. Press Force 1000 Hz.\nOptions' },
  { path: '/guide/help#software-support', title: 'Does a cheat or other software support Medius?', kind: 'anchor', section: 'Guide', crumb: 'Help', text: 'Medius does not keep a list of supported software.\nBindings\nAI access' },
  { path: '/dashboard/flash', title: 'Flash', kind: 'page', section: 'Dashboard', crumb: 'Flash', text: 'Choose a release and flash both chips over USB2.' },
  { path: 'https://discord.gg/example', title: 'Discord', kind: 'external', section: 'Elsewhere', crumb: 'discord.gg', text: 'Ask about medius firmware in chat.' },
];
const searcher = createSearcher(ENTRIES);

describe('supportSearch', () => {
  it('returns a Help answer as its first line with the absolute Help address', () => {
    const [hit] = supportSearch(searcher, 'logitech 125hz delay');
    expect(hit).toMatchObject({
      path: '/guide/help#logitech',
      title: 'My Logitech mouse feels delayed, or runs at 125 Hz',
      kind: 'help',
      text: 'Connect the box on the dashboard. Press Force 1000 Hz.',
      url: 'https://medius.k4tech.net/guide/help#logitech',
    });
  });

  it('returns a page match with the matching sentence and keeps other sites out', () => {
    const hits = supportSearch(searcher, 'flash release');
    expect(hits.some((h) => h.path === '/dashboard/flash' && h.kind === 'page' && h.text.includes('USB2'))).toBe(true);
    expect(supportSearch(searcher, 'discord chat medius firmware').some((h) => h.url.startsWith('https://discord'))).toBe(false);
  });

  it('honours the limit and gives nothing for an empty or unmatched query', () => {
    expect(supportSearch(searcher, 'medius', 1)).toHaveLength(1);
    expect(supportSearch(searcher, '')).toEqual([]);
    expect(supportSearch(searcher, 'zzzzzznomatch')).toEqual([]);
  });
});

const built: SearchIndex = { version: 1, built: '2026-12-19', entries: ENTRIES };
const sources: SearchSources = { releases: async () => null, stats: async () => null };
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'support-'));
  writeFileSync(join(dir, 'search-index.json'), JSON.stringify(built));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const post = (body: unknown) =>
  new Request('http://x/api/support/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('handleSupportSearch', () => {
  it('answers only its own path and takes POST', async () => {
    expect(await handleSupportSearch(new Request('http://x/guide'), dir, sources)).toBeNull();
    const res = await handleSupportSearch(new Request('http://x/api/support/search'), dir, sources);
    expect(res!.status).toBe(405);
  });

  it('answers a query with ranked docs and the Help fallback address', async () => {
    const res = (await handleSupportSearch(post({ query: '  logitech   125hz  ', limit: 1 }), dir, sources))!;
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = (await res.json()) as { query: string; results: { path: string }[]; helpUrl: string };
    expect(body.query).toBe('logitech 125hz');
    expect(body.results).toHaveLength(1);
    expect(body.results[0]!.path).toBe('/guide/help#logitech');
    expect(body.helpUrl).toBe(HELP_URL);
  });

  it('answers an empty query without searching', async () => {
    const res = (await handleSupportSearch(post({ query: '  ' }), dir, sources))!;
    expect(await res.json()).toEqual({ query: '', results: [], helpUrl: HELP_URL });
  });

  it('rejects malformed JSON and oversized bodies, never cached', async () => {
    const bad = new Request('http://x/api/support/search', { method: 'POST', body: '{' });
    const badRes = (await handleSupportSearch(bad, dir, sources))!;
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get('cache-control')).toBe('no-store');
    const big = new Request('http://x/api/support/search', { method: 'POST', body: 'x'.repeat(3000) });
    const bigRes = (await handleSupportSearch(big, dir, sources))!;
    expect(bigRes.status).toBe(413);
    expect(bigRes.headers.get('cache-control')).toBe('no-store');
  });

  it('says the index is not built instead of answering with nothing', async () => {
    rmSync(join(dir, 'search-index.json'));
    const res = (await handleSupportSearch(post({ query: 'flash' }), dir, sources))!;
    expect(res.status).toBe(503);
  });
});
