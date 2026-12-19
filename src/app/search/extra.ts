import { LINKS } from '../site';
import type { IndexEntry } from './types';

// The hand-kept part of search, kept small: readers' words for things the site names differently, words for
// a place that its page never uses, and other sites. Everything else comes from the pages. The build fails
// when an address here is no longer on the site.

// Each group's members stand for one another; a match through one scores half of a direct match.
export const SYNONYMS: string[][] = [
  ['report rate', 'polling rate', 'poll rate'],
  ['blue screen', 'bsod'],
  ['clip', 'macro'],
  ['firmware', 'fw'],
  ['update', 'upgrade'],
  ['inject', 'simulate'],
  ['checksum', 'crc'],
  ['keyboard', 'kb'],
  ['mouse', 'mice'],
];

// Extra words for an address, where readers ask with a word its page never uses.
export const KEYWORDS: Record<string, string[]> = {
  '/native': ['what is medius', 'about'],
  '/guide': ['getting started', 'first time', 'new box'],
  '/guide/compatibility': ['compatible', 'compatibility', 'supported devices'],
  '/guide/compatibility#reporting': ['broken', 'not working'],
  '/guide/compatibility#limits': ['1000hz'],
  '/guide/help': ['faq', 'questions', 'troubleshooting', 'support'],
  '/guide/help#how-install': ['flash', 'how to flash', 'flash firmware', 'install medius', 'flash medius', 'how do i flash', 'setup guide', 'cant flash', 'cant install', 'how install', 'how to install'],
  '/guide/help#in-use': ['dashboard open', 'close dashboard', 'disconnect dashboard', 'dashboard connected', 'dashboard stuck', 'dashboard wont open', 'dashboard not opening', 'box busy', 'cheat loader', 'cheat', 'loader', 'not connecting', "can't connect", 'box in use', 'in use', 'port busy', 'serial port busy', 'only one program'],
  '/guide/help#not-found': ['no device found', 'no devices found', 'device not found', 'not showing up', 'makcu not detected', 'makcu not showing up', 'box not detected', 'box not found', 'cant find makcu', 'cant find box', 'box not showing up', 'not listed', 'port not showing', 'no com port', 'com port missing'],
  '/guide/help#mouse-still': ['mouse not working', 'mouse doesnt work', 'mouse dont work', 'mouse stopped working', 'mouse dead', 'mouse broken', 'cursor not moving', 'cursor doesnt move', 'mouse not moving', 'cursor stuck', 'mouse stuck', 'mouse frozen'],
  '/guide/help#free': ['cost money', 'cost', 'price', 'pricing', 'how much', 'paid', 'do i have to pay', 'pay for'],
  '/guide/help#how-update': ['how to update', 'cant update', 'update firmware', 'update medius', 'update failed', 'update fails', 'wont update', 'how update'],
  '/guide/help#drivers': ['driver', 'install driver', 'need driver', 'usb driver', 'serial driver', 'windows driver'],
  '/guide/help#bsod': ['blue screen', 'blue screen crash', 'pc blue screens', 'windows blue screen', 'bsod'],
  '/guide/help#one-more-click': ['stuck on retry', 'press retry', 'retry button', 'retry keeps asking'],
  '/guide/help#stock-firmware': ['stock firmware', 'makcu firmware', 'firmware for makcu', 'original firmware', 'get firmware', 'how to get firmware', 'how get firmware', 'download firmware'],
  '/guide/help#no-options': ['no options', 'options missing', 'no options tab', 'options tab missing', 'where are options', 'missing options'],
  '/guide/help#flash-stopped': ['flash failed', 'flash error', 'flash stuck', 'flash failure', 'flashing stopped', 'flash stopped'],
  '/guide/help#nothing-to-install': ['install fails', 'install failed', 'installer fails', 'usb1 usb2 usb3'],
  '/guide/help#browsers': ['chrome', 'edge', 'firefox', 'browser support', 'which browser', 'safari', 'brave', 'opera', 'chrome only', 'edge only', 'chrome or edge'],
  '/guide/help#mouse-and-keyboard': ['usb hub', 'hub', 'mouse and keyboard', 'keyboard and mouse', 'two devices', 'combo receiver', 'only one device per box', 'one device per box', 'one box one device', 'one device', 'second box', 'two boxes', 'two makcus', 'one makcu', 'two mice', '2 mice', 'multiple mice', 'two keyboards', 'multiple devices', 'hub support', 'usb hub support'],
  '/guide/help#keyboard-attached': ['keyboard attached', 'keyboard not attached', 'keyboard flag', 'keyboard green', 'keyboard not showing', 'keyboard not detected', 'keyboard missing', 'keyboard interface', 'keyboard usb3', 'keyboard plugged into pc', 'keyboard status', 'keyboard not working', 'keyboard doesnt work', 'kb not working', 'kb doesnt work', 'keyboard stopped working', 'keyboard dead', 'keyboard broken'],
  '/guide/help#report': ['detected as keyboard', 'shows as keyboard', 'shows as a mouse', 'detected as mouse', 'mouse as keyboard', 'keyboard as mouse', 'classified as keyboard', 'wrong device', 'not detected'],
  '/guide/help#software-support': ['blurred', 'cheat', 'software support', 'supported software', 'cheese', 'does it support', 'my software', 'does it work with', 'does it work with cheese', 'does cheese work', 'work with cheese'],
  '/guide/help#ban-risk': ['undetected', 'safe', 'banned', 'ban', 'vanguard', 'vgk', 'eac', 'faceit', 'vac', 'risky', 'is it safe', 'safe to use', 'is medius safe', 'will i get banned', 'get banned', 'bannable', 'ban risk'],
  '/guide/help#serial-number': ['serial number', 'serial', 'spoof', 'descriptors', 'usb descriptors', 'change serial'],
  '/guide/help#older-version': ['downgrade', 'rollback', 'roll back', 'older firmware', 'old firmware', 'previous firmware', 'revert firmware'],
  '/dashboard/setup': ['install', 'installer', 'first install'],
  '/dashboard/update': ['update firmware', 'firmware update', 'outdated', 'out of date'],
  '/dashboard/flash': ['downgrade', 'older version', 'previous version', 'roll back', 'brick', 'bricked', 'recover', 'test firmware', 'custom firmware', 'stock firmware'],
  '/native/commands/update#rollback': ['brick', 'bricked'],
  '/dashboard#your-box': ['icon', 'box icon'],
  '/dashboard#box-name': ['rename'],
  '/dashboard/control': ['unstick', 'stuck key', 'stuck button'],
  '/dashboard/control#injection': ['drag'],
  '/dashboard/control#input-locks': ['damp'],
  '/dashboard/control#control-transfer': ['urb'],
  '/dashboard#bearing': ['sticky aim'],
  '/dashboard/stats': ['analytics'],
  '/native/commands/lock#bearing': ['sticky aim'],
  '/native/commands/lock#scale': ['negate', 'damp'],
  '/native/transport#serial': ['6000000'],
  '/library/guides/calls#smooth-motion': ['glide', 'teleport'],
  '/library/types/errors': ['refusal', 'refused', 'error codes'],
};

export const EXTERNAL: IndexEntry[] = [
  { path: LINKS.discord, title: 'Discord', kind: 'external', section: 'Elsewhere', crumb: 'discord.gg', text: 'The Medius community: help, device reports and releases.', keywords: ['community', 'chat', 'support', 'server', 'invite'] },
  { path: LINKS.github, title: 'GitHub', kind: 'external', section: 'Elsewhere', crumb: 'github.com', text: 'The Medius library and tools, open source.', keywords: ['source', 'code', 'repository', 'issues'] },
  { path: LINKS.crates, title: 'crates.io', kind: 'external', section: 'Elsewhere', crumb: 'crates.io', text: 'The medius Rust crate.', keywords: ['rust', 'crate', 'cargo'] },
  { path: LINKS.pypi, title: 'PyPI', kind: 'external', section: 'Elsewhere', crumb: 'pypi.org', text: 'The medius Python package.', keywords: ['python', 'pip', 'package'] },
];

// The entries with the hand-kept words added, and the other sites after them.
export function withExtra(entries: IndexEntry[]): IndexEntry[] {
  return [
    ...entries.map((e) => (KEYWORDS[e.path] ? { ...e, keywords: [...(e.keywords ?? []), ...KEYWORDS[e.path]] } : e)),
    ...EXTERNAL,
  ];
}

// Addresses given keywords here that no entry has.
export const strayKeywords = (entries: IndexEntry[]): string[] => {
  const paths = new Set(entries.map((e) => e.path));
  return Object.keys(KEYWORDS).filter((p) => !paths.has(p));
};
