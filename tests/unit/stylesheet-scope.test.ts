// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The dashboard's stylesheet stays loaded once a visitor has opened the dashboard, so a rule that starts at a bare
// class styles that class on every page. The landing table's filler rows once turned into 180 px drag pads that way.
// The class sets of every rule whose selector starts at a class, with no ancestor before it.
const startingCompounds = (css: string): string[][] => {
  const out: string[][] = [];
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of body.matchAll(/([^{}@]+)\{/g)) {
    for (const sel of m[1].split(',')) {
      const first = sel.trim().split(/[\s>+~]/)[0];
      if (first.startsWith('.')) out.push([...first.matchAll(/\.([\w-]+)/g)].map((c) => c[1]));
    }
  }
  return out;
};

const usedClasses = (dir: string): Set<string> => {
  const out = new Set<string>();
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.tsx'))) {
    const src = readFileSync(join(dir, f), 'utf8');
    for (const m of src.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(/\s+/)) if (c) out.add(c);
    for (const m of src.matchAll(/classList=\{\{([^}]*)\}\}/g)) for (const k of m[1].matchAll(/([\w-]+)\s*:/g)) out.add(k[1]);
  }
  return out;
};

describe('the dashboard stylesheet', () => {
  it('styles no class the landing page uses from a rule that starts at it', () => {
    const landing = usedClasses('src/app/pages/home');
    const hits = startingCompounds(readFileSync('src/styles/theme/dashboard.css', 'utf8'))
      .filter((cs) => cs.every((c) => landing.has(c)))
      .map((cs) => cs.map((c) => `.${c}`).join(''));
    expect([...new Set(hits)].sort()).toEqual([]);
  });
});
