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

const ANTI_CHEATS = [
  'eac', 'easy anti cheat', 'easyanticheat', 'easy anti-cheat', 'epic anti cheat',
  'vgk', 'vanguard', 'riot vanguard', 'riot anti cheat',
  'faceit', 'faceit ac', 'faceit anti cheat',
  'vac', 'valve anti cheat', 'steam vac', 'vac live',
  'battleye', 'battleye anti cheat', 'pubg battleye',
  'esea', 'ricochet', 'activision ricochet', 'call of duty anti cheat',
  'mhyprot', 'mhyprot2', 'mhyprot3', 'genshin anti cheat', 'hoyoverse anti cheat',
  'nprotect', 'gameguard', 'nprotect gameguard', 'xigncode', 'xigncode3',
  'punkbuster', 'fairfight', 'equ8', 'ace anti cheat', 'tencent ace',
];
const BAN_GAMES = [
  'valorant', 'fortnite', 'apex', 'apex legends', 'rust', 'pubg', 'cs2', 'csgo',
  'counter strike', 'overwatch', 'warzone', 'call of duty', 'cod', 'genshin',
  'rainbow six', 'r6', 'destiny', 'halo', 'the finals', 'marvel rivals',
];
const BAN_PHRASES = ['hwid ban', 'hardware ban', 'shadow ban', 'account ban', 'ban wave', 'banwave', 'ban risk', 'ban chance', 'get detected', 'get banned', 'undetected', 'anticheat', 'anti cheat', 'anti-cheat'];
const BAN_KEYWORDS = [
  ...ANTI_CHEATS,
  ...BAN_PHRASES,
  ...ANTI_CHEATS.flatMap((name) => ['detect', 'detected', 'detection', 'ban', 'banned', 'undetected', 'safe'].map((v) => `${name} ${v}`)),
  ...BAN_GAMES.flatMap((game) => ['detect', 'detected', 'ban', 'banned', 'vac', 'eac', 'vgk', 'vanguard', 'battleye', 'faceit', 'ricochet', 'anti cheat'].map((v) => `${game} ${v}`)),
];

// Extra words for an address, where readers ask with a word its page never uses.
export const KEYWORDS: Record<string, string[]> = {
  '/native': ['what is medius', 'about'],
  '/guide': ['getting started', 'first time', 'new box'],
  '/guide/compatibility': ['compatible', 'compatibility', 'supported devices', 'supported controllers', 'which controllers', 'steam controller'],
  '/guide/compatibility#reporting': ['broken', 'not working'],
  '/guide/compatibility#limits': ['1000hz'],
  '/guide/help': ['faq', 'questions', 'troubleshooting', 'support'],
  '/guide/help#how-install': ['flash', 'how to flash', 'flash firmware', 'install medius', 'flash medius', 'how do i flash', 'setup guide', 'cant flash', 'cant install', 'how install', 'how to install', 'get firmware', 'how to get firmware', 'how get firmware', 'download firmware', 'makcu firmware', 'firmware for makcu', 'medius firmware', 'install firmware', 'download medius', 'where do i get firmware', 'fw makcu', 'firmware makcu', 'setup medius', 'cant install medius', 'how 2 install medius', 'where download medius', 'how get fw'],
  '/guide/help#nothing-to-install': ['nothing to install', 'nothing to install to', 'install fails', 'install failed', 'installer fails', 'usb1 usb2 usb3', 'installer shows nothing', 'no device in installer', 'no devices in installer', 'usb not listed', 'device not listed', 'install button no devices', 'installer empty', 'nothing in installer'],
  '/guide/help#flash-stopped': ['flash failed', 'flash error', 'flash stuck', 'flash failure', 'flashing stopped', 'flash stopped', 'flash stopped halfway', 'flash froze', 'flash hung', 'bricked', 'did i brick it', 'brick'],
  '/guide/help#which-computer': ['which computer', 'which pc', 'install from laptop', 'use laptop', 'laptop', 'same pc', 'same computer', 'install computer'],
  '/guide/help#browsers': ['chrome', 'edge', 'firefox', 'browser support', 'which browser', 'safari', 'brave', 'opera', 'chrome only', 'edge only', 'chrome or edge', 'browser cant connect', 'browser not supported', 'browser unsupported', 'web serial', 'browser wont connect'],
  '/guide/help#insecure': ['page not secure', 'https warning', 'not secure', 'insecure page', 'https', 'warning'],
  '/guide/help#in-use': ['dashboard open', 'close dashboard', 'disconnect dashboard', 'dashboard connected', 'dashboard stuck', 'dashboard wont open', 'dashboard not opening', 'box busy', 'cheat loader', 'cheat', 'loader', 'not connecting', "can't connect", 'box in use', 'in use', 'port busy', 'serial port busy', 'only one program', 'another program open', 'another program', 'program open', 'tab open', 'cheat loader cant connect', 'device in use', 'says in use but nothing is open', 'another tab has this box open', 'cant open box', 'port wont open', 'restart pc to connect'],
  '/guide/help#wrong-port': ['no usb ids', 'wrong port', 'wrong com port', 'virtual com port', 'makcu toolkit', 'makcu driver', 'two ch343 ports', 'ch343', 'usb-enhanced-serial ch343', 'port isnt my box'],
  '/guide/help#not-found': ['box disappeared', 'browser cant see box', 'com port there but not listed', 'device manager shows it', 'no device found', 'no devices found', 'device not found', 'not showing up', 'makcu not detected', 'makcu not showing up', 'box not detected', 'box not found', 'cant find makcu', 'cant find box', 'box not showing up', 'not listed', 'port not showing', 'no com port', 'com port missing', 'pc cant see box', 'nothing shows up', 'nothing shows', 'box not showing', 'cant see box', 'no device'],
  '/guide/help#not-answering': ['box dead', 'dead box', 'no response from box', 'box unresponsive', 'box not responding', 'not answering', 'no response', 'box not answering'],
  '/guide/help#one-more-click': ['stuck on retry', 'press retry', 'retry button', 'retry keeps asking', 'keeps asking port', 'asks for port again', 'browser asks again', 'one more click', 'why does it keep asking', 'keeps asking for port'],
  '/guide/help#unreadable': ['cant read usb2', 'usb2 error', 'usb2 fail', 'read error', 'unplug usb2', 'unreadable', 'cant read from box'],
  '/guide/help#device-still': ['mouse not working', 'mouse doesnt work', 'mouse dont work', 'mouse stopped working', 'mouse dead', 'mouse broken', 'cursor not moving', 'cursor doesnt move', 'mouse not moving', 'cursor stuck', 'mouse stuck', 'mouse frozen', 'cursor frozen', 'mouse stopped', 'my mouse is dead', 'controller not working', 'controller doesnt work', 'controller not detected', 'controller dead', 'gamepad not working'],
  '/guide/help#report': ['detected as keyboard', 'shows as keyboard', 'shows as a mouse', 'detected as mouse', 'mouse as keyboard', 'keyboard as mouse', 'classified as keyboard', 'wrong device', 'not detected', 'device not supported', 'unsupported device', 'wrong device name', 'mouse misbehaves', 'device report', 'clone broken', 'usb tree', 'usb device tree', 'misbehaves', 'doesnt clone'],
  '/guide/help#logitech': ['logitech lag', 'laggy', 'mouse lag', 'mouse feels slow', 'logitech delay', 'logitech 125hz', 'logitech slow', 'mouse delayed', '125hz logitech', 'superlight', 'g pro superlight'],
  '/guide/help#late-clicks': ['click delay', 'clicks late', 'late clicks', 'click lag', 'buttons lag', 'mouse click lag', 'exact polling', 'clicks arrive late'],
  '/guide/help#no-options': ['no options', 'options missing', 'no options tab', 'options tab missing', 'where are options', 'missing options', 'why no options', 'options tab', 'options not showing'],
  '/guide/help#razer-8k': ['razer synapse', 'razer 8k', 'razer 8000hz', 'razer 125hz', '8000hz', 'razer', 'synapse'],
  '/guide/help#mouse-and-keyboard': ['usb hub', 'hub', 'mouse and keyboard', 'keyboard and mouse', 'two devices', 'combo receiver', 'only one device per box', 'one device per box', 'one box one device', 'one device', 'second box', 'two boxes', 'two makcus', 'one makcu', 'two mice', '2 mice', 'multiple mice', 'two keyboards', 'multiple devices', 'hub support', 'usb hub support', 'kb and mouse', 'mouse and kb', 'one box two devices'],
  '/guide/help#keyboard-attached': ['keyboard attached', 'keyboard not attached', 'keyboard flag', 'keyboard green', 'keyboard not showing', 'keyboard not detected', 'keyboard missing', 'keyboard interface', 'keyboard usb3', 'keyboard plugged into pc', 'keyboard status', 'keyboard not working', 'keyboard doesnt work', 'kb not working', 'kb doesnt work', 'keyboard stopped working', 'keyboard dead', 'keyboard broken', 'keyboard light green', 'kb not detected', 'keyboard green light', 'kb light green', 'keyboard attached green'],
  '/guide/help#software': ['my software doesnt work', 'cheat doesnt work', 'software doesnt work', 'scripts stopped working', 'scripts stopped', 'old cheat', 'software broken', 'my cheat stopped', 'cheat stopped working', 'old script', 'my software stopped working'],
  '/guide/help#software-support': ['blurred', 'cheat', 'software support', 'supported software', 'cheese', 'does it support', 'my software', 'does it work with cheese', 'does cheese work', 'work with cheese', 'cheese not working', 'does cheese support medius', 'blurred support', 'is cheese supported', 'does my cheat work', 'cheese support', 'cheese doesnt work', 'is cheese working', 'does blurred work'],
  '/guide/help#protocol-changes': ['scripts break after update', 'software update required', 'protocol changed', 'protocol change', 'protocol changes', 'need updating', 'break after update', 'release notes', 'software needs updating', 'scripts break'],
  '/guide/help#baud': ['baud', 'baud rate', '6000000', '6,000,000', 'serial baud', 'which baud'],
  '/guide/help#too-old': ['too old to update', 'too old', 'old version cant update', 'old firmware no update', 'needs installer', 'old version installer', 'update needs installer', 'v3.1 update', 'cant update old version'],
  '/guide/help#how-update': ['how to update', 'cant update', 'update firmware', 'update medius', 'update failed', 'update fails', 'wont update', 'how update'],
  '/guide/help#not-on-version': ['update reverted', 'didnt update', 'still old version after update', 'update went back', 'came back old version', 'not on version', 'reverted', 'update reverted back'],
  '/guide/help#newer-protocol': ['newer firmware', 'firmware too new', 'protocol newer', 'newer protocol', 'reload page', 'firmware newer than page'],
  '/guide/help#free': ['cost money', 'cost', 'price', 'pricing', 'how much', 'paid', 'do i have to pay', 'pay for', 'free updates', 'updates free', 'will updates be free', 'free forever', 'is it paid'],
  '/guide/help#drivers': ['driver', 'install driver', 'need driver', 'usb driver', 'serial driver', 'windows driver', 'no driver', 'do i need driver', 'driver needed', 'drivers needed'],
  '/guide/help#bsod': ['blue screen', 'blue screen crash', 'pc blue screens', 'windows blue screen', 'bsod', 'crashes on connect', 'crash on connect', 'windows crash', 'pc crash', 'crashes pc'],
  '/guide/help#stock-firmware': ['stock firmware', 'original firmware', 'go back to stock', 'back to stock', 'restore stock', 'revert to stock', 'stock makcu', 'uninstall medius', 'remove medius', 'restore makcu', 'makcu stock', 'back to makcu', 'uninstall medius firmware'],
  '/guide/help#why': ['why medius', 'what is medius', 'why use medius', 'benefits', 'open protocol', 'what does medius do', 'about medius'],
  '/guide/help#ban-risk': ['undetected', 'detected', 'detect', 'detects', 'detection', 'safe', 'banned', 'ban', 'risky', 'is it safe', 'safe to use', 'is medius safe', 'will i get banned', 'bannable', ...BAN_KEYWORDS],
  '/guide/help#serial-number': ['serial number', 'serial', 'spoof', 'descriptors', 'usb descriptors', 'change serial', 'rewrite descriptors', 'patch descriptors', 'descriptor', 'change serial number'],
  '/guide/help#systems': ['mac', 'macos', 'linux', 'windows', 'os', 'operating system', 'platform', 'supported systems', 'supported os', 'operating systems', 'compatible systems', 'which systems'],
  '/guide/help#controller': ['controller', 'controllers', 'gamepad', 'gamepads', 'joystick', 'does medius support controllers', 'controller support', 'xbox controller', 'ps4', 'ps5', 'ps4 controller', 'ps5 controller', 'playstation controller', 'dualsense controller', 'switch controller', 'nintendo', 'dualshock', 'xbox elite', 'does it work with controller'],
  '/guide/help#controller-bluetooth': ['bluetooth', 'wireless controller', 'bluetooth controller', 'pair controller'],
  '/guide/help#controller-audio': ['controller headset', 'headset jack', 'controller audio', 'controller microphone', 'controller no sound'],
  '/guide/help#dualsense-linux': ['dualsense linux', 'dualsense no sound', 'dualsense audio linux', 'ps5 controller linux', 'controller sound linux'],
  '/guide/help#steam-puck': ['puck', 'steam puck', 'puck disconnects', 'puck keeps disconnecting', 'steam controller disconnects', 'steam controller keeps disconnecting', 'puck not working', 'patch the puck'],
  '/guide/help#controller-console': ['console', 'playstation', 'xbox', 'does it work on console', 'does it work on ps5', 'does it work on xbox', 'xbox series x'],
  '/guide/help#open-source': ['open source', 'source code', 'is firmware open', 'github', 'closed source', 'is source open', 'source available', 'is it open source', 'firmware closed'],
  '/guide/help#older-version': ['downgrade', 'rollback', 'roll back', 'older firmware', 'old firmware', 'previous firmware', 'revert firmware', 'old version', 'go back version', 'previous version', 'older version', 'install old version', 'old medius', 'older medius'],
  '/dashboard/setup': ['install', 'installer', 'first install'],
  '/dashboard/update': ['update firmware', 'firmware update', 'outdated', 'out of date'],
  '/dashboard/flash': ['downgrade', 'older version', 'previous version', 'roll back', 'brick', 'bricked', 'recover', 'test firmware', 'custom firmware', 'stock firmware'],
  '/native/commands/update#rollback': ['brick', 'bricked'],
  '/dashboard#your-box': ['icon', 'box icon'],
  '/dashboard#box-name': ['rename'],
  '/dashboard/control': ['unstick', 'stuck key', 'stuck button'],
  '/dashboard/control#injection': ['drag'],
  '/dashboard/control#locks': ['input locks'],
  '/dashboard/control#input-locks': ['damp'],
  '/dashboard/control#catch': ['input catch'],
  '/dashboard/control#control-transfer': ['urb'],
  '/dashboard#bearing': ['sticky aim'],
  '/dashboard/stats': ['analytics'],
  '/native/commands/lock#bearing': ['sticky aim'],
  '/native/commands/lock#scale': ['negate', 'damp'],
  '/native/commands/output': ['rumble', 'vibration', 'lightbar', 'light bar', 'adaptive triggers', 'caps lock light', 'keyboard leds'],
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
