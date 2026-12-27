// @vitest-environment node
import { expect, it } from 'vitest';
import { checkResults } from '../../src/app/data/comparison/check';
import { generate, toolTests } from '../../src/app/data/comparison/generate';
import type { MeasureRow, OutcomeRow } from '../../src/app/data/comparison/types';
import { DATA, LATENCY, input } from './helpers/comparison-runs';

const rowOf = (r: ReturnType<typeof generate>['results'], id: string): unknown =>
  r.categories.flatMap((c) => c.sections.flatMap((s) => s.tables.flatMap((t) => t.rows as { id?: string }[]))).find((x) => x.id === id);

it('reads a measure from its run and rounds to resolution', () => {
  const { results, faults } = generate(input());
  expect(faults).toEqual([]);
  const row = rowOf(results, 'lat-p50') as MeasureRow;
  expect(row.stock).toMatchObject({ value: 0.76 });
  expect(row.medius).toMatchObject({ value: 0.53 });
  expect(row.native).toMatchObject({ value: 0.5 });
  expect(row.stock.src).toEqual([{ file: 'runs/stock/20261103-100000.json', ptr: '/tests/latency/runs/0/lat/p50', unit: 'us' }]);
});

it('sums a count of a total', () => {
  const row = rowOf(generate(input()).results, 'lat-delivered') as MeasureRow;
  expect(row.stock).toMatchObject({ value: 98, of: 100 });
  expect(row.medius).toMatchObject({ value: 100, of: 100 });
  expect(row.stock.src).toHaveLength(2);
});

it('rejects mismatched test versions', () => {
  expect(generate(input({ latencyVersion: 1 })).faults).toContainEqual(expect.stringMatching(/latency.*stock.*version 1.*2/));
});

it('rejects a medius run off the current release', () => {
  expect(generate(input({ medius: '3.4.7' })).faults).toContainEqual(expect.stringMatching(/medius.*3\.4\.7.*3\.5\.0/));
});

it('rejects a test run more than once', () => {
  expect(generate(input({ runs: 2 })).faults).toContainEqual(expect.stringMatching(/latency on stock has 2 runs; it needs 1/));
});

it('fails a defect whose rows no longer show it', () => {
  const i = input();
  i.defects = [{ id: 'medius-slow', box: 'medius', text: 'Medius is slow.', rows: ['lat-p50'] }];
  expect(generate(i).faults).toContainEqual(expect.stringMatching(/medius-slow.*lat-p50/));
});

it('fails a reference to a missing row', () => {
  const i = input();
  i.defects = [{ id: 'gone', box: 'stock', text: 'See {row:no-such-row:stock}.', rows: ['lat-p50'] }];
  expect(generate(i).faults).toContainEqual(expect.stringMatching(/gone.*no-such-row/));
});

it("fills a defect's row reference", () => {
  expect(generate(input()).results.defects[0].text).toBe('Stock takes 0.76 ms to move.');
});

it('the output passes checkResults', () => {
  expect(checkResults(generate(input()).results)).toEqual([]);
});

it('a defect shows on a count short of its total, or an outcome short of the best', () => {
  const i = input({ stockData: 'Some data lost' });
  i.defects = [
    { id: 'drops', box: 'stock', text: 'Stock drops moves.', rows: ['lat-delivered'] },
    { id: 'loses', box: 'stock', text: 'Stock loses data.', rows: ['data-mouse'] },
    { id: 'medius-drops', box: 'medius', text: 'Medius drops moves.', rows: ['lat-delivered'] },
  ];
  expect(generate(i).faults).toEqual(['defect medius-drops: row lat-delivered no longer shows medius short of the best']);
});

it('refuses a defect the other box has too', () => {
  const faults = (stock: number, medius: number) => {
    const i = input();
    i.tests.push({ id: 'bulk', version: 1, category: 'devices', layout: 'main', boxes: ['stock', 'medius'],
      tables: [{ section: 'reach', order: 2, kind: 'measure', label: 'Bulk', key: 'Endpoint', unit: '/s', better: 'higher', rows: [{ id: 'bulk-in', label: 'Bulk IN', ptr: '/box', native_ptr: '/native' }] }] });
    const run = (box: number) => ({ version: 1, layout: 'main', legs: ['start'], devices: [], state: {}, integrity: {}, runs: [{ box, native: 15000 }] });
    i.runs[0].doc.tests.bulk = run(stock);
    i.runs[1].doc.tests.bulk = run(medius);
    i.defects = [{ id: 'slow', box: 'stock', text: 'Bulk is slow.', rows: ['bulk-in'] }];
    return generate(i).faults;
  };
  expect(faults(4000, 14900)).toEqual([]);
  expect(faults(4000, 8500)).toEqual(['defect slow: row bulk-in shows medius short of the best too']);
  expect(faults(14900, 15000)).toEqual(['defect slow: row bulk-in no longer shows stock short of the best']);
});

it('lists the tests a run without the emulator takes, in id order: those with a still leg, and those with no legs', () => {
  const i = input();
  i.tests = [
    { ...LATENCY, legs: [{ id: 'moving', device: 'sim:moving' }, { id: 'rest', device: 'still-mouse' }, { id: 'keys', device: 'still-keyboard' }] },
    { ...DATA, legs: [{ id: 'mouse', device: 'sim:mouse' }] },
    { id: 'adoption', version: 1, category: 'devices', layout: 'main', boxes: ['stock', 'medius'], tables: [] },
  ];
  expect(toolTests(i.tests, generate(i).results)).toEqual([
    { id: 'adoption', devices: [], sections: [] },
    { id: 'latency', devices: ['still-mouse', 'still-keyboard'], sections: ['timing'] },
  ]);
});

it("places a test in every section its rows appear in, another test's tables included, in the results' order", () => {
  const i = input();
  const borrowed = { section: 'reach', order: 2, kind: 'measure' as const, label: 'Move', key: 'Moves', unit: 'ms', rows: [{ id: 'reach-lat', label: 'p50', test: 'latency', ptr: '/lat/p50', unit: 'us' }] };
  i.tests = [
    { ...DATA, legs: [{ id: 'mouse', device: 'sim:mouse' }], tables: [...DATA.tables, borrowed] },
    { ...LATENCY, legs: [{ id: 'rest', device: 'still-composite' }] },
  ];
  const { results, faults } = generate(i);
  expect(faults).toEqual([]);
  expect(toolTests(i.tests, results)).toEqual([{ id: 'latency', devices: ['still-composite'], sections: ['timing', 'reach'] }]);
});

it("reads native beside each box's own runs where the test has no native runs", () => {
  const i = input();
  i.tests.push({
    id: 'bulk',
    version: 1,
    category: 'devices',
    layout: 'native',
    boxes: ['stock', 'medius'],
    tables: [{ section: 'reach', order: 2, kind: 'measure', label: 'Bulk', key: 'Endpoint', unit: '/s', better: 'higher', resolution: 1,
      rows: [{ id: 'bulk-in', label: 'Bulk IN', ptr: '/box', native_ptr: '/native' }] }],
  });
  const run = (box: number, native: number) => ({ version: 1, layout: 'native', legs: ['start'], devices: [], state: {}, integrity: {}, runs: [{ box, native }] });
  i.runs[0].doc.tests.bulk = run(3996, 13093);
  i.runs[1].doc.tests.bulk = run(8758, 13110);
  const { results, faults } = generate(i);
  expect(faults).toEqual([]);
  const row = rowOf(results, 'bulk-in') as MeasureRow;
  expect(row.native).toMatchObject({ lo: 13093, hi: 13110 });
  expect(row.native!.src).toHaveLength(2);
  expect(checkResults(results)).toEqual([]);
});
