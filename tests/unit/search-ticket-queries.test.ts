import { describe, expect, it } from 'vitest';
import { HELP_ITEMS } from '../../src/app/data/help';
import { KEYWORDS, SYNONYMS } from '../../src/app/search/extra';
import { createSearcher } from '../../src/app/search/rank';
import { searchApi } from '../../server/search';
import type { IndexEntry } from '../../src/app/search/types';

const help = (): IndexEntry[] =>
  HELP_ITEMS.map((item) => {
    const path = `/guide/help#${item.id}`;
    return {
      path,
      title: item.q,
      kind: 'anchor',
      section: 'Guide',
      crumb: 'Help',
      text: item.a,
      keywords: KEYWORDS[path] ?? [],
    };
  });

const PAGES: IndexEntry[] = [
  { path: '/dashboard/flash', title: 'Flash', kind: 'page', section: 'Dashboard', crumb: 'Flash', text: 'Flash a MAKCU box by hand from Chrome or Edge: any Medius release from v3.2.0 on, a .bin file from the Flashing page, or MAKCU stock.', keywords: KEYWORDS['/dashboard/flash'] ?? [] },
  { path: '/dashboard/setup', title: 'Setup', kind: 'page', section: 'Dashboard', crumb: 'Setup', text: 'Install Medius on a MAKCU box over USB1 and USB3 in Chrome or Edge.', keywords: KEYWORDS['/dashboard/setup'] ?? [] },
  { path: '/guide/help', title: 'Help', kind: 'page', section: 'Guide', crumb: '', text: 'Troubleshooting and FAQ for MAKCU owners on Medius.', keywords: KEYWORDS['/guide/help'] ?? [] },
  { path: '/native/commands/rewrite', title: 'REWRITE', kind: 'page', section: 'Native API', crumb: 'Commands', text: 'REWRITE rules patch, replace or answer packets at a surface.', keywords: KEYWORDS['/native/commands/rewrite'] ?? [] },
];
const searcher = createSearcher([...help(), ...PAGES], { synonyms: SYNONYMS });

const QUERIES: [string, string][] = [
  ['how do i flash medius', '/guide/help#how-install'],
  ['does blurred support medius', '/guide/help#software-support'],
  ['cheese not detect makcu with ur fw', '/guide/help#software-support'],
  ['will i get banned using medius on eac', '/guide/help#ban-risk'],
  ['can i connect mouse and keyboard with usb hub', '/guide/help#mouse-and-keyboard'],
  ['how to change the serial number', '/guide/help#serial-number'],
  ['my logitech mouse runs at 125hz', '/guide/help#logitech'],
  ['how to downgrade older firmware', '/guide/help#older-version'],
  ['my mouse is not detected', '/guide/help#report'],
  ['do i need drivers', '/guide/help#drivers'],
  ['does medius support controllers', '/guide/help#controller'],
  ['my keyboard shows as a mouse', '/guide/help#report'],
  ['only one device per box', '/guide/help#mouse-and-keyboard'],
  ['dashboard open cheat wont connect', '/guide/help#in-use'],
  ['keyboard attached green', '/guide/help#keyboard-attached'],
  ['keyboard not showing as attached', '/guide/help#keyboard-attached'],
  ['my kb doesnt work', '/guide/help#keyboard-attached'],
  ['logitech doesnt work', '/guide/help#logitech'],
  ['logitech poll rate', '/guide/help#logitech'],
  ['logitech g pro superlight runs at 125hz', '/guide/help#logitech'],
  ['options not showing', '/guide/help#no-options'],
  ['logitech mouse is not working', '/guide/help#logitech'],
  ['logitech stopped working', '/guide/help#logitech'],
  ['my mouse dont work', '/guide/help#mouse-still'],
  ['mouse stopped working', '/guide/help#mouse-still'],
  ['cant flash', '/guide/help#how-install'],
  ['cant update', '/guide/help#how-update'],
  ['is it safe', '/guide/help#ban-risk'],
  ['is it free', '/guide/help#free'],
  ['does medius cost money', '/guide/help#free'],
  ['does it work with cheese', '/guide/help#software-support'],
  ['blue screen', '/guide/help#bsod'],
  ['two mice', '/guide/help#mouse-and-keyboard'],
  ['hub support', '/guide/help#mouse-and-keyboard'],
  ['downgrade', '/guide/help#older-version'],
  ['driver', '/guide/help#drivers'],
  ['box in use', '/guide/help#in-use'],
  ['dashbord wont open', '/guide/help#in-use'],
  ['no device found', '/guide/help#not-found'],
  ['how to get the fw for makcu', '/guide/help#how-install'],
  ['stock firmware', '/guide/help#stock-firmware'],
  ['firefox', '/guide/help#browsers'],
  ['no options tab', '/guide/help#no-options'],
  ['flash failed', '/guide/help#flash-stopped'],
  ['eac detect?', '/guide/help#ban-risk'],
  ['mac?', '/guide/help#systems'],
  ['controller?', '/guide/help#controller'],
  ['install medius', '/guide/help#how-install'],
  ['how update', '/guide/help#how-update'],
  ['update medius', '/guide/help#how-update'],
  ['where do i get firmware for makcu', '/guide/help#how-install'],
  ['download firmware', '/guide/help#how-install'],
  ['old firmware', '/guide/help#older-version'],
  ['uninstall medius', '/guide/help#stock-firmware'],
  ['installer shows nothing', '/guide/help#nothing-to-install'],
  ['flash stopped halfway', '/guide/help#flash-stopped'],
  ['what is medius', '/guide/help#why'],
  ['vgk detect?', '/guide/help#ban-risk'],
  ['easy anti cheat detect?', '/guide/help#ban-risk'],
  ['valve anti cheat?', '/guide/help#ban-risk'],
  ['faceit ac?', '/guide/help#ban-risk'],
  ['mhyprot detect?', '/guide/help#ban-risk'],
  ['cs2 vac?', '/guide/help#ban-risk'],
  ['hwid ban?', '/guide/help#ban-risk'],
];

describe('ticket-style query checks', () => {
  it.each(QUERIES)('%s finds %s in the top 3, and first when filtering to Help answers', (query, expected) => {
    expect(searchApi(searcher, query, { limit: 3 }).map((r) => r.path)).toContain(expected);
    expect(searchApi(searcher, query, { limit: 3, kinds: ['help'] })[0]?.path).toBe(expected);
  });
});
