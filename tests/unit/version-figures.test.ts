import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PROTO_VER } from '../../src/dashboard/protocol/opcode';

const pages = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? pages(p) : p.endsWith('.tsx') ? [p] : [];
  });
const SOURCES = pages('src/app/pages').map((file) => {
  const raw = readFileSync(file, 'utf8');
  // JSX puts a label and its value on separate lines, so each page is matched as one line of text.
  const flat = raw.replace(/\{' '\}/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  return { file, raw, flat };
});

// Phrases that state the protocol a current box speaks.
const PROTO_NOW = [
  /\bproto_ver (?:==|!=|is|other than) (\d+)/g,
  /\bA value other than (\d+) means/g,
  /\bproto_ver: (\d+)/g,
  /\bProtocol version (\d+)/g,
  /(?<![A-Z_])PROTO_VER (\d+)/g,
  /\bproto-(\d+) host/g,
  /protocol version, expected (\d+)/g,
  /the firmware speaks \((\d+) here\)/g,
  /(?:firmware|fw) \d+\.\d+\.\d+,? \(?proto(?:col)? (\d+)/gi,
];
const ABI_NOW = [/\bABI version (\d+)/g, /\babi (\d+)/g, /C ABI version of the loaded library \(currently (\d+) ?\)/g];

const hits = (res: RegExp[], text: (s: (typeof SOURCES)[number]) => string) =>
  SOURCES.flatMap((s) => res.flatMap((re) => [...text(s).matchAll(re)].map((m) => ({ file: s.file, n: Number(m[1]) }))));

describe('version figures on the pages', () => {
  it('give the dashboard\'s protocol wherever they state the current one', () => {
    const found = hits(PROTO_NOW, (s) => s.flat);
    const bytes = SOURCES.flatMap((s) =>
      [...s.raw.matchAll(/value: '([0-9A-F]{2})', name: 'proto'/g)].map((m) => ({ file: s.file, n: parseInt(m[1], 16) })),
    );
    for (const f of ['native/Introduction.tsx', 'native/Connection.tsx', 'library/Connection.tsx', 'native/commands/Requests.tsx'])
      expect(found.some((h) => h.file.endsWith(f)), f).toBe(true);
    expect(bytes.length).toBeGreaterThan(0);
    for (const h of [...found, ...bytes]) expect(`${h.file}: ${h.n}`).toBe(`${h.file}: ${PROTO_VER}`);
    // An example of a box on another protocol names one relative to the current, so a bump can't make it current.
    for (const s of SOURCES) expect(`${s.file}: ${/unknown protocol version[^`]*proto_ver: \d/.test(s.raw)}`).toBe(`${s.file}: false`);
  });

  it('give one C ABI version', () => {
    const found = hits(ABI_NOW, (s) => s.flat);
    expect(found.length).toBeGreaterThanOrEqual(5);
    for (const h of found) expect(`${h.file}: ${h.n}`).toBe(`${h.file}: ${found[0].n}`);
  });
});
