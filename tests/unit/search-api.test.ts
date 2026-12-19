import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handleSearchApi, HELP_URL, searchApi } from '../../server/search';
import { createSearcher } from '../../src/app/search/rank';
import { groupOf, matchesFilter } from '../../src/app/search/groups';
import type { IndexEntry, SearchIndex } from '../../src/app/search/types';
import type { SearchSources } from '../../server/searchIndex';

const e = (path: string, title: string, o: Partial<IndexEntry> = {}): IndexEntry => ({
  path,
  title,
  kind: path.includes('#') ? 'section' : 'page',
  section: 'Guide',
  crumb: '',
  text: '',
  ...o,
});

const ENTRIES: IndexEntry[] = [
  e('/guide/help#logitech', 'My Logitech mouse feels delayed, or runs at 125 Hz', { kind: 'anchor', crumb: 'Help', text: 'Connect the box on the dashboard. Press Force 1000 Hz.' }),
  e('/guide/help#q-input', 'Mouse and keyboard', { kind: 'anchor', crumb: 'Help', text: '' }),
  e('/dashboard/flash', 'Flash', { section: 'Dashboard', text: 'Choose a release and flash both chips over USB2.' }),
  e('/dashboard/changelog#v3.5.0', 'v3.5.0', { kind: 'release', section: 'Dashboard', crumb: 'Changelog', caption: '1 December 2026', text: 'Flash delay fixed.' }),
  e('/guide/compatibility#device-test', 'Test Mouse', { kind: 'device', crumb: 'Devices', caption: 'Supported', text: 'Mouse · flash mode' }),
  e('https://discord.gg/x', 'Discord', { kind: 'external', section: 'Elsewhere', text: 'Ask about flash in chat.' }),
];
const searcher = createSearcher(ENTRIES);

describe('search groups and filters', () => {
  it('puts every entry in one group and keeps empty Help headings out of help', () => {
    expect(groupOf(ENTRIES[0]!)).toBe('help');
    expect(groupOf(ENTRIES[1]!)).toBe('docs');
    expect(groupOf(ENTRIES[2]!)).toBe('docs');
    expect(groupOf(ENTRIES[3]!)).toBe('releases');
    expect(groupOf(ENTRIES[4]!)).toBe('devices');
    expect(groupOf(ENTRIES[5]!)).toBe('external');
    expect(matchesFilter(ENTRIES[1]!, { groups: ['docs'] })).toBe(true);
    expect(matchesFilter(ENTRIES[1]!, { groups: ['help'] })).toBe(false);
    expect(matchesFilter(ENTRIES[2]!, { sections: ['Dashboard'] })).toBe(true);
    expect(matchesFilter(ENTRIES[2]!, { sections: ['Guide'] })).toBe(false);
  });

  it('filters before rank caps so a filtered group is not hidden by other groups', () => {
    const many = createSearcher([
      ...Array.from({ length: 8 }, (_, i) => e(`/dashboard/p${i}`, `Flash page ${i}`, { section: 'Guide', text: 'flash flash' })),
      e('/guide/help#flash', 'Flash answer', { kind: 'anchor', section: 'Guide', crumb: 'Help', text: 'flash' }),
    ]);
    expect(many.search('flash').map((h) => h.entry.path)).not.toContain('/guide/help#flash');
    expect(many.search('flash', 5, { filter: { groups: ['help'] } }).map((h) => h.entry.path)).toEqual(['/guide/help#flash']);
  });

  it('searches the API with kind and section filters and returns the general shape', () => {
    const all = searchApi(searcher, 'flash');
    expect(all.map((r) => [r.kind, r.path])).toEqual(expect.arrayContaining([
      ['docs', '/dashboard/flash'],
      ['releases', '/dashboard/changelog#v3.5.0'],
      ['devices', '/guide/compatibility#device-test'],
      ['external', 'https://discord.gg/x'],
    ]));
    expect(searchApi(searcher, 'logitech', { kinds: ['help'] }).map((r) => r.path)).toEqual(['/guide/help#logitech']);
  });

  it('returns the snippet, text, caption and absolute URL, and an empty text for empty entries', () => {
    const [help] = searchApi(searcher, 'logitech 125', { kinds: ['help'] });
    expect(help).toMatchObject({
      path: '/guide/help#logitech',
      kind: 'help',
      section: 'Guide',
      crumb: 'Help',
      caption: null,
      text: 'Connect the box on the dashboard. Press Force 1000 Hz.',
      snippet: 'Connect the box on the dashboard.',
      url: 'https://medius.k4tech.net/guide/help#logitech',
    });
    const [empty] = searchApi(searcher, 'mouse keyboard', { kinds: ['docs'] });
    expect(empty?.text).toBe('');
    const external = searchApi(searcher, 'flash').find((r) => r.kind === 'external');
    expect(external?.url).toBe('https://discord.gg/x');
  });
});

const built: SearchIndex = { version: 1, built: '2026-12-19', entries: ENTRIES };
const sources: SearchSources = { releases: async () => null, stats: async () => null };
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'search-api-'));
  writeFileSync(join(dir, 'search-index.json'), JSON.stringify(built));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const post = (body: unknown) =>
  new Request('http://x/api/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('handleSearchApi', () => {
  it('answers only /api/search and takes POST', async () => {
    expect(await handleSearchApi(new Request('http://x/guide'), dir, sources)).toBeNull();
    const res = await handleSearchApi(new Request('http://x/api/search'), dir, sources);
    expect(res!.status).toBe(405);
    expect(res!.headers.get('cache-control')).toBe('no-store');
  });

  it('answers a query with filters and normalises whitespace', async () => {
    const res = (await handleSearchApi(post({ query: '  flash  ', limit: 2, kinds: ['releases', 'devices'], sections: ['Dashboard'] }), dir, sources))!;
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = (await res.json()) as { query: string; results: { path: string }[]; helpUrl: string };
    expect(body.query).toBe('flash');
    expect(body.results.map((r) => r.path)).toEqual(['/dashboard/changelog#v3.5.0']);
    expect(body.helpUrl).toBe(HELP_URL);
  });

  it('rejects unknown kinds, unknown sections, bad limits and long queries', async () => {
    for (const body of [
      { query: 'flash', kinds: ['bogus'] },
      { query: 'flash', kinds: [] },
      { query: 'flash', sections: [] },
      { query: 'flash', sections: ['Bogus'] },
      { query: 'flash', limit: 0 },
      { query: 'flash', limit: 51 },
      { query: 'x'.repeat(501) },
    ]) {
      const res = (await handleSearchApi(post(body), dir, sources))!;
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('answers an empty query without searching', async () => {
    const res = (await handleSearchApi(post({ query: '  ' }), dir, sources))!;
    expect(await res.json()).toEqual({ query: '', results: [], helpUrl: HELP_URL });
  });

  it('rejects malformed JSON and oversized bodies, never cached', async () => {
    const bad = new Request('http://x/api/search', { method: 'POST', body: '{' });
    const badRes = (await handleSearchApi(bad, dir, sources))!;
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get('cache-control')).toBe('no-store');
    const big = new Request('http://x/api/search', { method: 'POST', body: 'x'.repeat(3000) });
    const bigRes = (await handleSearchApi(big, dir, sources))!;
    expect(bigRes.status).toBe(413);
    expect(bigRes.headers.get('cache-control')).toBe('no-store');
  });

  it('says the index is not built instead of answering with nothing', async () => {
    rmSync(join(dir, 'search-index.json'));
    const res = (await handleSearchApi(post({ query: 'flash' }), dir, sources))!;
    expect(res.status).toBe(503);
  });

  it('rejects invalid kinds and limits on an empty query or before the index is built', async () => {
    const emptyBad = (await handleSearchApi(post({ query: '', kinds: ['bogus'] }), dir, sources))!;
    expect(emptyBad.status).toBe(400);
    const emptySections = (await handleSearchApi(post({ query: '', sections: ['Bogus'] }), dir, sources))!;
    expect(emptySections.status).toBe(400);
    rmSync(join(dir, 'search-index.json'));
    const badLimit = (await handleSearchApi(post({ query: 'flash', limit: 0 }), dir, sources))!;
    expect(badLimit.status).toBe(400);
    const badKind = (await handleSearchApi(post({ query: 'flash', kinds: ['bogus'] }), dir, sources))!;
    expect(badKind.status).toBe(400);
  });
});
