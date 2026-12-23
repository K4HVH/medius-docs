import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ANSWER_THRESHOLD, answerPassage, answerQuery, handleAnswerApi, resetAnswerRateForTests } from '../../server/answer';
import { HELP_URL } from '../../server/search';
import { HELP_ITEMS } from '../../src/app/data/help';
import { KEYWORDS } from '../../src/app/search/extra';
import type { IndexEntry, SearchIndex } from '../../src/app/search/types';
import type { Reranker } from '../../server/crossEncoder';

const e = (path: string, title: string, o: Partial<IndexEntry> = {}): IndexEntry => ({
  path,
  title,
  kind: path.includes('#') ? 'anchor' : 'page',
  section: 'Guide',
  crumb: '',
  text: '',
  ...o,
});

const ENTRIES: IndexEntry[] = [
  e('/guide/help#logitech', 'My Logitech mouse runs at 125 Hz', { kind: 'anchor', crumb: 'Help', text: 'Press Force 1000 Hz.' }),
  e('/guide/help#in-use', 'Another program has the box open', { kind: 'anchor', crumb: 'Help', text: 'Close the dashboard or press Disconnect.' }),
  e('/guide/help#empty', 'Mouse and keyboard', { kind: 'anchor', crumb: 'Help', text: '' }),
  e('/dashboard/flash', 'Flash', { section: 'Dashboard', text: 'Flash both chips over USB2.' }),
  e('/dashboard/changelog#v3.5.0', 'v3.5.0', { kind: 'release', section: 'Guide', text: 'Flash delay fixed.' }),
  e('https://discord.gg/x', 'Discord', { kind: 'external', section: 'Elsewhere', text: 'Ask about flash in chat.' }),
];

const built: SearchIndex = { version: 1, built: '2026-12-19', entries: ENTRIES };
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'answer-api-'));
  writeFileSync(join(dir, 'search-index.json'), JSON.stringify(built));
  resetAnswerRateForTests();
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const post = (body: unknown) =>
  new Request('http://x/api/answer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const reranker = (scores: number[]): { fn: Reranker; calls: { query: string; passages: string[] }[] } => {
  const calls: { query: string; passages: string[] }[] = [];
  return {
    calls,
    fn: async (query, passages) => {
      calls.push({ query, passages });
      return scores;
    },
  };
};

describe('answerPassage', () => {
  it('joins the title, crumb, section and clipped text, and keeps search keywords out', () => {
    const p = answerPassage(e('/guide/help#x', 'Title', { crumb: 'Help', text: 'long text', keywords: ['alias', 'a'.repeat(600)] }));
    expect(p).toBe('Title\nHelp\nGuide\nlong text');
  });
});

describe('answerQuery', () => {
  it('reranks only Help answers, returns the top limit and gates on the threshold', async () => {
    const r = reranker([1, 10]);
    const res = await answerQuery(ENTRIES, '  logitech  125hz ', { limit: 1, threshold: 5, reranker: r.fn });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0]!.query).toBe('logitech 125hz');
    expect(r.calls[0]!.passages).toHaveLength(2);
    expect(r.calls[0]!.passages[0]).toContain('My Logitech mouse runs at 125 Hz');
    expect(res.query).toBe('logitech 125hz');
    expect(res.confident).toBe(true);
    expect(res.helpUrl).toBe(HELP_URL);
    expect(res.results).toHaveLength(1);
    expect(res.results[0]).toMatchObject({
      path: '/guide/help#in-use',
      kind: 'help',
      section: 'Guide',
      crumb: 'Help',
      caption: null,
      text: 'Close the dashboard or press Disconnect.',
      url: 'https://medius.k4tech.net/guide/help#in-use',
      score: 10,
    });
    expect(typeof res.results[0]!.snippet).toBe('string');
  });

  it('reports not confident when the top score is below the threshold, and uses the default threshold', async () => {
    const r = reranker([ANSWER_THRESHOLD - 0.01, 1]);
    const res = await answerQuery(ENTRIES, 'qwertyuiop', { reranker: r.fn });
    expect(res.confident).toBe(false);
    expect(res.results).toHaveLength(2);
    expect(res.results[0]!.path).toBe('/guide/help#logitech');
    const r2 = reranker([ANSWER_THRESHOLD, 1]);
    expect((await answerQuery(ENTRIES, 'qwertyuiop', { reranker: r2.fn })).confident).toBe(true);
  });

  it('fixes adjacent-swap and doubled-letter typos from the index vocabulary before reranking', async () => {
    const entries = [e('/guide/help#work', 'My Logitech mouse does not work', { kind: 'anchor', crumb: 'Help', text: 'Mouse work work.' })];
    const r = reranker([10]);
    const res = await answerQuery(entries, 'my logitech mosue doesnt workk', { reranker: r.fn });
    expect(r.calls[0]!.query).toBe('my logitech mouse doesnt work');
    expect(res.query).toBe('my logitech mosue doesnt workk');
  });

  it('expands docs synonyms before reranking', async () => {
    for (const [input, expected] of [
      ['how to get the fw', 'how to get the firmware'],
      ['logitech polling rate', 'logitech report rate'],
      ['crc check', 'checksum check'],
    ] as const) {
      const r = reranker([10]);
      const entries = [e('/guide/help#x', 'Help', { kind: 'anchor', crumb: 'Help', text: 'Firmware.' })];
      await answerQuery(entries, input, { reranker: r.fn });
      expect(r.calls[0]!.query).toBe(expected);
    }
  });

  it('accepts a strong matching keyword hit when the cross-encoder agrees below threshold', async () => {
    const entries = [
      e('/guide/help#kb', 'Why is keyboard not attached?', { kind: 'anchor', crumb: 'Help', text: 'Plug the keyboard into USB3.', keywords: ['keyboard not working', 'keyboard doesnt work'] }),
      e('/guide/help#other', 'Other', { kind: 'anchor', crumb: 'Help', text: 'Other answer.' }),
    ];
    const r = reranker([2, 0]);
    const res = await answerQuery(entries, 'my kb doesnt work', { reranker: r.fn });
    expect(r.calls[0]!.query).toBe('my keyboard doesnt work');
    expect(res.confident).toBe(true);
    expect(res.results[0]!.path).toBe('/guide/help#kb');
  });

  it('accepts messy help phrasing through the keyword confirmation', async () => {
    const entries: IndexEntry[] = HELP_ITEMS.map((item) => {
      const path = `/guide/help#${item.id}`;
      return { path, title: item.q, kind: 'anchor', section: 'Guide', crumb: 'Help', text: item.a, keywords: KEYWORDS[path] ?? [] };
    });
    const cases: [string, string][] = [
      ['my kb doesnt work', 'keyboard-attached'],
      ['logitech doesnt work', 'logitech'],
      ['logitech poll rate', 'logitech'],
      ['logitech g pro superlight runs at 125hz', 'logitech'],
      ['options not showing', 'no-options'],
      ['logitech mouse is not working', 'logitech'],
      ['logitech stopped working', 'logitech'],
      ['cant flash', 'how-install'],
      ['cant update', 'how-update'],
      ['is it safe', 'ban-risk'],
      ['is it free', 'free'],
      ['does it work with cheese', 'software-support'],
      ['two mice', 'mouse-and-keyboard'],
      ['hub support', 'mouse-and-keyboard'],
      ['driver', 'drivers'],
      ['dashbord wont open', 'in-use'],
      ['no device found', 'not-found'],
      ['does medius cost money', 'free'],
      ['eac detect?', 'ban-risk'],
      ['mac?', 'systems'],
      ['controller?', 'controller'],
      ['how to get the fw for makcu', 'how-install'],
      ['where do i get firmware for makcu', 'how-install'],
      ['download firmware', 'how-install'],
      ['stock firmware', 'stock-firmware'],
    ];
    for (const [q, id] of cases) {
      const target = `/guide/help#${id}`;
      const at = entries.findIndex((e) => e.path === target);
      const reranker: Reranker = async (_query, passages) => passages.map((_, i) => (i === at ? 0 : -10));
      const res = await answerQuery(entries, q, { reranker, limit: 1 });
      expect(res.results[0]!.path, q).toBe(target);
      expect(res.confident, q).toBe(true);
    }
  });

  it('puts a high-scoring keyword answer first when the cross-encoder picks another entry below threshold', async () => {
    const entries: IndexEntry[] = HELP_ITEMS.map((item) => {
      const path = `/guide/help#${item.id}`;
      return { path, title: item.q, kind: 'anchor', section: 'Guide', crumb: 'Help', text: item.a, keywords: KEYWORDS[path] ?? [] };
    });
    const stock = entries.findIndex((e) => e.path === '/guide/help#stock-firmware');
    const install = entries.findIndex((e) => e.path === '/guide/help#how-install');
    const reranker: Reranker = async (_query, passages) => passages.map((_, i) => (i === stock ? 1 : i === install ? 0 : -10));
    const res = await answerQuery(entries, 'download firmware', { reranker, limit: 2 });
    expect(res.confident).toBe(true);
    expect(res.results[0]!.path).toBe('/guide/help#how-install');
  });

  it('prefers a high-scoring keyword answer even when the cross-encoder is confident elsewhere', async () => {
    const entries: IndexEntry[] = HELP_ITEMS.map((item) => {
      const path = `/guide/help#${item.id}`;
      return { path, title: item.q, kind: 'anchor', section: 'Guide', crumb: 'Help', text: item.a, keywords: KEYWORDS[path] ?? [] };
    });
    const notOn = entries.findIndex((e) => e.path === '/guide/help#not-on-version');
    const older = entries.findIndex((e) => e.path === '/guide/help#older-version');
    const reranker: Reranker = async (_query, passages) => passages.map((_, i) => (i === notOn ? 9 : i === older ? 0 : -10));
    const res = await answerQuery(entries, 'old firmware', { reranker, limit: 2 });
    expect(res.confident).toBe(true);
    expect(res.results[0]!.path).toBe('/guide/help#older-version');
  });

  it('returns an empty result without calling the model for a blank query', async () => {
    const r = reranker([]);
    expect(await answerQuery(ENTRIES, '   ', { reranker: r.fn })).toEqual({ query: '', confident: false, results: [], helpUrl: HELP_URL });
    expect(r.calls).toEqual([]);
  });

  it('rejects a score list that does not match the Help entries', async () => {
    await expect(answerQuery(ENTRIES, 'logitech', { reranker: async () => [1] })).rejects.toThrow('invalid score list');
    await expect(answerQuery(ENTRIES, 'logitech', { reranker: async () => [1, 2, 3] })).rejects.toThrow('invalid score list');
    await expect(answerQuery(ENTRIES, 'logitech', { reranker: async () => [NaN, 1] })).rejects.toThrow('invalid score list');
    await expect(answerQuery(ENTRIES, 'logitech', { reranker: async () => [Infinity, 1] })).rejects.toThrow('invalid score list');
  });
});

describe('handleAnswerApi', () => {
  it('answers only /api/answer and takes POST', async () => {
    expect(await handleAnswerApi(new Request('http://x/guide'), dir, { reranker: reranker([]).fn })).toBeNull();
    const res = await handleAnswerApi(new Request('http://x/api/answer'), dir, { reranker: reranker([]).fn });
    expect(res!.status).toBe(405);
    expect(res!.headers.get('cache-control')).toBe('no-store');
    expect(res!.headers.get('allow')).toBe('POST');
  });

  it('answers a query and returns the shape with no-store', async () => {
    const r = reranker([10, 1]);
    const res = (await handleAnswerApi(post({ query: 'logitech', limit: 2 }), dir, { reranker: r.fn, threshold: 5 }))!;
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = (await res.json()) as { query: string; confident: boolean; results: { path: string }[]; helpUrl: string };
    expect(body.query).toBe('logitech');
    expect(body.confident).toBe(true);
    expect(body.results.map((x) => x.path)).toEqual(['/guide/help#logitech', '/guide/help#in-use']);
    expect(body.helpUrl).toBe(HELP_URL);
  });

  it('answers an empty query without calling the model', async () => {
    const r = reranker([]);
    const res = (await handleAnswerApi(post({ query: '  ' }), dir, { reranker: r.fn }))!;
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ query: '', confident: false, results: [], helpUrl: HELP_URL });
    expect(r.calls).toEqual([]);
  });

  it('rejects malformed JSON, oversized bodies, bad types, limits and long queries', async () => {
    const bad = new Request('http://x/api/answer', { method: 'POST', body: '{' });
    const badRes = (await handleAnswerApi(bad, dir, { reranker: reranker([]).fn }))!;
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get('cache-control')).toBe('no-store');
    const big = new Request('http://x/api/answer', { method: 'POST', body: 'x'.repeat(3000) });
    expect((await handleAnswerApi(big, dir, { reranker: reranker([]).fn }))!.status).toBe(413);
    for (const body of [
      { query: 4 },
      { query: 'x'.repeat(501) },
      { query: 'x', limit: 0 },
      { query: 'x', limit: 11 },
      { query: 'x', limit: 1.5 },
      { query: 'x', limit: '2' },
    ]) {
      const res = (await handleAnswerApi(post(body), dir, { reranker: reranker([]).fn }))!;
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect((await handleAnswerApi(new Request('http://x/api/answer', { method: 'POST', body: '[]' }), dir, { reranker: reranker([]).fn }))!.status).toBe(400);
  });

  it('says the index is missing and says the model is unavailable, never cached', async () => {
    rmSync(join(dir, 'search-index.json'));
    const missing = (await handleAnswerApi(post({ query: 'x' }), dir, { reranker: reranker([]).fn }))!;
    expect(missing.status).toBe(503);
    expect(missing.headers.get('cache-control')).toBe('no-store');

    writeFileSync(join(dir, 'search-index.json'), JSON.stringify(built));
    const failed = (await handleAnswerApi(post({ query: 'x' }), dir, { reranker: async () => { throw new Error('boom'); } }))!;
    expect(failed.status).toBe(503);
    expect(failed.headers.get('cache-control')).toBe('no-store');
  });

  it('refuses foreign browser origins and accepts same-site requests', async () => {
    const r = reranker([10, 1]);
    const foreign = new Request('http://medius.k4tech.net/api/answer', {
      method: 'POST',
      headers: { origin: 'https://evil.test', 'content-type': 'application/json' },
      body: JSON.stringify({ query: 'logitech' }),
    });
    const denied = (await handleAnswerApi(foreign, dir, { reranker: r.fn }))!;
    expect(denied.status).toBe(403);
    expect(denied.headers.get('cache-control')).toBe('no-store');
    expect(await denied.json()).toEqual({ error: 'Not from this site.' });
    expect(r.calls).toEqual([]);
    const same = new Request('http://medius.k4tech.net/api/answer', {
      method: 'POST',
      headers: { origin: 'https://medius.k4tech.net', 'content-type': 'application/json' },
      body: JSON.stringify({ query: 'logitech' }),
    });
    expect((await handleAnswerApi(same, dir, { reranker: r.fn }))!.status).toBe(200);
  });

  it('caps concurrent inference and frees slots when a query finishes', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let calls = 0;
    const fn: Reranker = async () => {
      calls++;
      await gate;
      return [10, 1];
    };
    const first = handleAnswerApi(post({ query: 'logitech' }), dir, { reranker: fn });
    const second = handleAnswerApi(post({ query: 'logitech' }), dir, { reranker: fn });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toBe(2);
    const busy = (await handleAnswerApi(post({ query: 'logitech' }), dir, { reranker: fn }))!;
    expect(busy.status).toBe(429);
    expect(busy.headers.get('retry-after')).toBe('5');
    expect(await busy.json()).toEqual({ error: 'Too many queries in flight.' });
    release();
    expect([(await first)!.status, (await second)!.status]).toEqual([200, 200]);
    expect((await handleAnswerApi(post({ query: 'logitech' }), dir, { reranker: fn }))!.status).toBe(200);
  });

  it('limits answer queries per client and recovers after the window', async () => {
    let t = 0;
    resetAnswerRateForTests({ now: () => t, limits: { perAddress: 2, total: 3, addresses: 10 } });
    const r = reranker([1, 1]);
    const call = (clientIp: string) => handleAnswerApi(post({ query: 'logitech' }), dir, { reranker: r.fn, clientIp });
    expect((await call('a'))!.status).toBe(200);
    expect((await call('a'))!.status).toBe(200);
    const limited = (await call('a'))!;
    expect(limited.status).toBe(429);
    expect(limited.headers.get('cache-control')).toBe('no-store');
    expect(limited.headers.get('retry-after')).toBe('60');
    expect(await limited.json()).toEqual({ error: 'Too many queries.' });
    expect((await call('b'))!.status).toBe(200);
    expect((await call('c'))!.status).toBe(429);
    t += 60_000;
    expect((await call('c'))!.status).toBe(200);
  });
});
