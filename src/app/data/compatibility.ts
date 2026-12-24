export type Verdict = 'works' | 'partial' | 'doesnt';

export interface CompatEntry {
  name: string;
  kind: 'mouse' | 'keyboard' | 'pad' | 'other';
  verdict: Verdict;
  note?: string;
  vidpid?: string;
  // The latest release on the day of the report.
  reported?: string;
}

export const VERDICT_LABEL: Record<Verdict, string> = { works: 'Supported', partial: 'Partial', doesnt: 'Unsupported' };
// The status lamp's colour.
export const VERDICT_TONE: Record<Verdict, string> = { works: 'ok', partial: 'warn', doesnt: 'bad' };
export const KIND_LABEL: Record<CompatEntry['kind'], string> = { mouse: 'Mouse', keyboard: 'Keyboard', pad: 'Game pad', other: 'Other' };

// Owners' reports from the Discord #✅-device-reports channel. Where two disagree, the newer wins, and a
// release that names a device wins over an older report. Names follow the maker's spelling.
export const COMPAT: readonly CompatEntry[] = [
  { name: 'Ace 68 Pro', kind: 'keyboard', verdict: 'doesnt', reported: 'v3.0.1' },
  { name: 'AE64 Pro', kind: 'keyboard', verdict: 'works', reported: 'v3.4.6' },
  { name: 'Ajazz AJ159 APEX', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'ATK 68 RX', kind: 'keyboard', verdict: 'doesnt', reported: 'v2.3.2' },
  { name: 'ATK A9 Ultimate', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'ATK F1 V3 Ultimate+', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'ATK NK mouse NANO dongle', kind: 'mouse', verdict: 'partial', note: 'Needs a replug after a PC restart', vidpid: '373b:1216', reported: 'v3.5.0' },
  { name: 'ATK X1 NK 8K', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'ATK Y9 Ultimate', kind: 'mouse', verdict: 'works', reported: 'v3.2.0' },
  { name: 'ATK Zero 8K', kind: 'mouse', verdict: 'works', reported: 'v2.2.1' },
  { name: 'Attack Shark R11 Ultra', kind: 'mouse', verdict: 'works', reported: 'v3.4.6' },
  { name: 'Attack Shark R5 Ultra', kind: 'mouse', verdict: 'partial', note: "Over wireless, the vendor's app can't detect it", reported: 'v3.0.1' },
  { name: 'Attack Shark V3 PRO', kind: 'mouse', verdict: 'works', reported: 'v3.1.0' },
  { name: 'Attack Shark X3', kind: 'mouse', verdict: 'works', reported: 'v3.2.1' },
  { name: 'Attack Shark X8SE', kind: 'mouse', verdict: 'works', reported: 'v3.2.0' },
  { name: 'AULA SC580', kind: 'mouse', verdict: 'works', reported: 'v3.3.4' },
  { name: 'AULA SC800', kind: 'mouse', verdict: 'works', reported: 'v3.3.4' },
  { name: 'AULA SC900 Pro', kind: 'mouse', verdict: 'works', reported: 'v3.3.4' },
  { name: 'Corsair SABRE PRO Champion Series', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'Corsair SABRE v3 PRO', kind: 'mouse', verdict: 'works', reported: 'v3.5.0' },
  { name: 'Endgame Gear OP1 8k', kind: 'mouse', verdict: 'works', reported: 'v3.1.0' },
  { name: 'Endgame Gear OP1 8k v2', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'Endgame Gear OP1w 4k v2', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'G-Wolves Lycan', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'G-Wolves Vuk', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'GK61', kind: 'keyboard', verdict: 'works', reported: 'v2.3.2' },
  { name: 'Glorious Model O 2 PRO', kind: 'mouse', verdict: 'works', reported: 'v3.5.0' },
  { name: 'Glorious Model O- Wireless', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'Glorious Model O3', kind: 'mouse', verdict: 'partial', note: "Works wired at 1000 Hz only; wireless doesn't", reported: 'v3.0.1' },
  { name: 'HyperX Alloy Core RGB', kind: 'keyboard', verdict: 'works', reported: 'v3.5.0' },
  { name: 'HyperX Pulsefire', kind: 'mouse', verdict: 'doesnt', reported: 'v3.4.1' },
  { name: 'IQUNIX EV63', kind: 'keyboard', verdict: 'partial', note: "Keystrokes don't reach software properly", reported: 'v3.3.4' },
  { name: 'Keychron Q1 HE', kind: 'keyboard', verdict: 'works', reported: 'v3.3.4' },
  { name: 'Kysona M600', kind: 'mouse', verdict: 'works', reported: 'v3.4.2' },
  { name: 'Kysona M600 V2', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'LAMZU Atlantis Mini', kind: 'mouse', verdict: 'works', reported: 'v3.1.0' },
  { name: 'LAMZU Atlantis V2', kind: 'mouse', verdict: 'works', reported: 'v3.1.0' },
  { name: 'LAMZU Maya 8K Champion Edition', kind: 'mouse', verdict: 'works', reported: 'v3.2.1' },
  { name: 'LAMZU Maya X 8K', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'Lenovo KB317W', kind: 'keyboard', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Lenovo MA204W', kind: 'mouse', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Logitech G PRO X', kind: 'mouse', verdict: 'works', reported: 'v3.1.0' },
  { name: 'Logitech G PRO X SUPERLIGHT', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'Logitech G PRO X SUPERLIGHT 2', kind: 'mouse', verdict: 'works', note: 'Needs Imperfect clone and the Wire rate forced to 1000 Hz, or it runs at 125 Hz', reported: 'v3.4.5' },
  { name: 'Logitech G PRO X TKL', kind: 'keyboard', verdict: 'works', note: 'Shares one receiver with a G PRO X SUPERLIGHT; both work with the default options', reported: 'v3.4.5' },
  { name: 'Logitech G PRO X2 SUPERSTRIKE', kind: 'mouse', verdict: 'works', note: 'Wireless needs Imperfect clone and the Wire rate forced to 1000 Hz', reported: 'v3.5.0' },
  { name: 'Logitech G402', kind: 'mouse', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Logitech G502 HERO', kind: 'mouse', verdict: 'works', vidpid: '046d:c08b', reported: 'v2.2.0' },
  { name: 'Logitech G502 LIGHTSPEED', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'Logitech G502 X LIGHTSPEED', kind: 'mouse', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Logitech K270', kind: 'keyboard', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Logitech M185', kind: 'mouse', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Logitech POWERPLAY', kind: 'other', verdict: 'works', reported: 'v2.2.0' },
  { name: 'MCHOSE A7X Ultra', kind: 'mouse', verdict: 'works', reported: 'v3.4.6' },
  { name: 'MCHOSE G3 V2', kind: 'mouse', verdict: 'works', reported: 'v3.4.1' },
  { name: 'MCHOSE Jet 75', kind: 'keyboard', verdict: 'doesnt', note: 'Keys jam, and the lighting changes on its own', reported: 'v3.5.0' },
  { name: 'MelGeek MADE68 Air', kind: 'keyboard', verdict: 'doesnt', note: 'Types as if keys were mashed', vidpid: '0416:0114', reported: 'v3.4.7' },
  { name: 'Nextech XC5146', kind: 'keyboard', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Ninjutso Sora V2', kind: 'mouse', verdict: 'works', reported: 'v3.2.1' },
  { name: 'Nyfter Nyf25', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'Pulsar TenZ Signature Edition', kind: 'mouse', verdict: 'works', reported: 'v3.5.0' },
  { name: 'Pulsar X2 CrazyLight', kind: 'mouse', verdict: 'works', reported: 'v3.1.0' },
  { name: 'Pulsar X2H CrazyLight', kind: 'mouse', verdict: 'works', reported: 'v3.2.1' },
  { name: 'Pulsar ZywOo The Chosen Mouse Medium', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'Razer BlackWidow Chroma V2', kind: 'keyboard', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Razer Cobra', kind: 'mouse', verdict: 'works', reported: 'v3.4.1' },
  { name: 'Razer DeathAdder Essential', kind: 'mouse', verdict: 'works', reported: 'v3.1.0' },
  { name: 'Razer DeathAdder V3 Pro', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'Razer Huntsman Elite', kind: 'keyboard', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Razer Huntsman V3 Pro TKL', kind: 'keyboard', verdict: 'doesnt', note: 'Reconnects every ~5 s', vidpid: '1532:02a7', reported: 'v3.5.0' },
  { name: 'Razer Mamba Elite', kind: 'mouse', verdict: 'works', reported: 'v2.2.0' },
  { name: 'Razer Naga V2 Pro', kind: 'mouse', verdict: 'works', reported: 'v3.5.0' },
  { name: 'Razer Viper Mini', kind: 'mouse', verdict: 'works', reported: 'v3.5.0' },
  { name: 'Razer Viper Mini SE', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'Razer Viper V3 Pro', kind: 'mouse', verdict: 'works', vidpid: '1532:00c1', reported: 'v3.4.5' },
  { name: 'Razer Viper V4 Pro', kind: 'mouse', verdict: 'works', note: 'Needs Imperfect clone and the mouse at 1000 Hz; turn Exact polling off if clicks arrive late', vidpid: '1532:00e6', reported: 'v3.5.0' },
  { name: 'Scyrox V6', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'SteelSeries Rival 3', kind: 'mouse', verdict: 'works', reported: 'v3.2.1' },
  { name: 'Swiftpoint Z3', kind: 'mouse', verdict: 'works', reported: 'v3.0.1' },
  { name: 'Vaxee XE Wireless', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'VXE R1 NearLink', kind: 'mouse', verdict: 'works', reported: 'v3.2.1' },
  { name: 'VXE R1 Pro', kind: 'mouse', verdict: 'works', reported: 'v3.2.1' },
  { name: 'Wooting 60HE+', kind: 'keyboard', verdict: 'works', note: 'Needs Imperfect clone', vidpid: '31e3:1322', reported: 'v3.4.4' },
  { name: 'Wooting Two HE', kind: 'keyboard', verdict: 'works', note: 'Needs Imperfect clone', reported: 'v3.4.4' },
  { name: 'Zaopin Z1 Pro Max', kind: 'mouse', verdict: 'partial', note: "Works wired; wireless doesn't", reported: 'v3.4.1' },
  { name: 'Zaunkoenig M3K', kind: 'mouse', verdict: 'works', reported: 'v3.4.5' },
  { name: 'ZOWIE EC1', kind: 'mouse', verdict: 'partial', note: 'The wheel sometimes scrolls the wrong way', reported: 'v3.5.0' },
];
