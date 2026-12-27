// A controller in use: the native values it reports and what the game sends it, one step every 100 ms. Each event
// is sent only while a subscription covers it. A keyboard's Caps Lock light goes on and off.

import {
  CatchClass,
  ClockDomain,
  Direction,
  INJ_BTN,
  INJ_KEY,
  INJ_MEDIA,
  KEY_LIGHT,
  KeyLight,
  PAD_AXIS,
  PAD_BTN,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  PAD_UNTIL_CHANGED,
  PadButton,
  PadEffect,
  PadOut,
  type Caps,
  type CatchEvent,
  type PadCaps,
  type PadValue,
  type Usage,
  hasKeyboard,
  hasMouse,
  padHas,
  padIds,
} from '../dashboard/protocol';

const STEPS = 40;

const FEEDBACK = new Uint8Array([0x21, 0xf0, 0x03, 0x00, 0xb0, 0x6d, 0x1b, 0, 0, 0, 0]);
const WEAPON = new Uint8Array([0x25, 0x84, 0x00, 0x06, 0, 0, 0, 0, 0, 0, 0]);

// With `sides`, a subscription to one direction counts only when one of them is on that side of 0: a value now and
// before, 1 for a press or -1 for a release.
type Covers = (cls: number, id: number, sides?: number[]) => boolean;

const numberOf = (v: PadValue | undefined, id: number): number => {
  if (!v) return 0;
  switch (v.kind) {
    case 'axes':
      return [v.lx, v.ly, v.rx, v.ry, v.lt, v.rt][id];
    case 'motion':
      return [...v.gyro, ...v.accel][id];
    case 'haptic':
      return v.peak;
    case 'effect':
      return v.strength;
    case 'colour':
      return Math.max(v.r, v.g, v.b);
    case 'finger':
      return 0;
    default:
      return v.level;
  }
};
// A finger's direction is its contact, so a finger that only moves is on neither side.
const sidesOf = (v: PadValue, was: PadValue | undefined, id: number): number[] => {
  if (v.kind !== 'finger') return [numberOf(v, id), numberOf(was, id)];
  return [v.down === (was?.kind === 'finger' && was.down) ? 0 : v.down ? 1 : -1];
};

const now = () => (Date.now() * 1000) >>> 0;
const clkOf = (cls: number) => (cls === PAD_OUT || cls === KEY_LIGHT ? ClockDomain.Device : ClockDomain.Host);
const padEvent = (cls: number, id: number, value: PadValue, clk = clkOf(cls)): CatchEvent => ({
  kind: 'pad',
  pad: { tsUs: now(), clk, cls, id, value },
});
const usageEvent = (cls: number, dir: Direction, usages: Usage[]): CatchEvent => ({
  kind: 'usages',
  snapshot: {
    tsUs: now(),
    clk: dir === Direction.Both ? ClockDomain.Device : clkOf(cls),
    cls: cls as CatchClass,
    dir,
    usages,
  },
});

// What a subscription starts with: the switches held now (dir 0), a controller's values, and each output the game wrote.
export function startingState(caps: Caps, covers: Covers): CatchEvent[] {
  const { pad } = caps;
  const switches: [number, Usage[], boolean][] = [
    [INJ_BTN, [], hasMouse(caps)],
    [INJ_KEY, [], hasKeyboard(caps)],
    [INJ_MEDIA, [], caps.keyboard.hasConsumer],
    [PAD_BTN, [], pad.buttons !== 0n],
    [PAD_TOUCH, [], pad.touch !== 0],
    [KEY_LIGHT, [{ cls: KEY_LIGHT, id: KeyLight.NumLock }], caps.keyLights !== 0n],
  ];
  const written: [PadOut, PadValue][] = [
    [PadOut.EffectLeft, { kind: 'effect', type: PadEffect.Feedback, start: 4, end: 9, strength: 6, hz: 0, effect: FEEDBACK }],
    [PadOut.EffectRight, { kind: 'effect', type: PadEffect.Weapon, start: 2, end: 7, strength: 7, hz: 0, effect: WEAPON }],
    [PadOut.LightColour, { kind: 'colour', r: 0, g: 64, b: 255 }],
    [PadOut.LightPlayer, { kind: 'light', level: 0b00100 }],
    [PadOut.LightMute, { kind: 'light', level: 2 }],
    [PadOut.LightGuide, { kind: 'light', level: 20 }],
  ];
  const any = (cls: number) => Array.from({ length: 64 }, (_, id) => id).some((id) => covers(cls, id));
  return [
    ...switches.filter(([cls, , has]) => has && any(cls)).map(([cls, held]) => usageEvent(cls, Direction.Both, held.filter((u) => covers(cls, u.id)))),
    ...(pad.axes && any(PAD_AXIS) ? [padEvent(PAD_AXIS, 0, { kind: 'axes', lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 }, ClockDomain.Device)] : []),
    ...padIds(pad, PAD_TOUCH)
      .filter((id) => covers(PAD_TOUCH, id))
      .map((id) => padEvent(PAD_TOUCH, id, { kind: 'finger', down: false, x: 0, y: 0 }, ClockDomain.Device)),
    ...written.filter(([id]) => padHas(pad, PAD_OUT, id) && covers(PAD_OUT, id)).map(([id, v]) => padEvent(PAD_OUT, id, v)),
  ];
}

// What a controller that leaves its dongle lets go of: every button and finger up, every stick and trigger at 0.
export function atRest(pad: PadCaps, covers: Covers): CatchEvent[] {
  const watched = (cls: number) => padIds(pad, cls).filter((id) => covers(cls, id, cls === PAD_BTN || cls === PAD_TOUCH ? [-1] : undefined));
  return [
    ...[PAD_BTN, PAD_TOUCH].filter((cls) => watched(cls).length).map((cls) => usageEvent(cls, Direction.Negative, [])),
    ...(watched(PAD_AXIS).length ? [padEvent(PAD_AXIS, 0, { kind: 'axes', lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 })] : []),
    ...watched(PAD_TOUCH).map((id) => padEvent(PAD_TOUCH, id, { kind: 'finger', down: false, x: 0, y: 0 })),
  ];
}

export function lightScript(covers: Covers): (step: number) => CatchEvent[] {
  return (step) => {
    const on = step % 30 === 14;
    if (step % 15 !== 14 || !covers(KEY_LIGHT, KeyLight.CapsLock, [on ? 1 : -1])) return [];
    const lit = [KeyLight.NumLock, ...(on ? [KeyLight.CapsLock] : [])].filter((id) => covers(KEY_LIGHT, id));
    return [usageEvent(KEY_LIGHT, on ? Direction.Positive : Direction.Negative, lit.map((id) => ({ cls: KEY_LIGHT, id })))];
  };
}

export function padScript(pad: PadCaps, watches: Covers): (step: number) => CatchEvent[] {
  const face = padHas(pad, PAD_BTN, PadButton.South) ? PadButton.South : (padIds(pad, PAD_BTN)[0] ?? 0);
  const last = new Map<string, PadValue>();
  return (step) => {
    const out: CatchEvent[] = [];
    const turn = (step / STEPS) * 2 * Math.PI;
    const at = step % STEPS;
    const send = (cls: number, id: number, value: PadValue) => {
      const was = last.get(`${cls}:${id}`);
      last.set(`${cls}:${id}`, value);
      const ids = cls === PAD_AXIS || cls === PAD_MOTION ? padIds(pad, cls) : [id];
      const moved = (i: number) => (cls !== PAD_AXIS && value.kind !== 'haptic') || numberOf(value, i) !== numberOf(was, i);
      if (!ids.some((i) => padHas(pad, cls, i) && moved(i) && watches(cls, i, sidesOf(value, was, i)))) return;
      out.push(padEvent(cls, id, value));
    };
    const edge = (cls: number, id: number, down: boolean) => {
      if (!padHas(pad, cls, id) || !watches(cls, id, [down ? 1 : -1])) return;
      out.push(usageEvent(cls, down ? Direction.Positive : Direction.Negative, down ? [{ cls, id }] : []));
    };
    const has = (id: number) => padHas(pad, PAD_AXIS, id);

    send(PAD_AXIS, 0, {
      kind: 'axes',
      lx: Math.round(24000 * Math.cos(turn)),
      ly: Math.round(24000 * Math.sin(turn)),
      rx: Math.round(-6000 * Math.sin(turn)),
      ry: 0,
      lt: 0,
      rt: has(5) ? Math.round(32767 * (1 - Math.cos(turn))) : 0,
    });
    send(PAD_MOTION, 0, {
      kind: 'motion',
      gyro: [Math.round(42000 * Math.sin(turn)), -1200, Math.round(8000 * Math.cos(turn))],
      accel: [18000, 998000, -42000],
    });
    if (at === 5 || at === 15) edge(PAD_BTN, face, at === 5);
    if (at === 8 || at === 30) edge(PAD_TOUCH, 0, at === 8);
    if (at >= 8 && at <= 30) {
      send(PAD_TOUCH, 0, { kind: 'finger', down: at < 30, x: 12000 + 1400 * Math.min(at, 29), y: 30000 });
    }
    if (at === 10) send(PAD_OUT, PadOut.MotorLow, { kind: 'motor', level: 45000, ms: 400 });
    if (at === 10 || at === 30) send(PAD_OUT, PadOut.MotorHigh, { kind: 'motor', level: at === 10 ? 16000 : 0, ms: PAD_UNTIL_CHANGED });
    if (at === 20) send(PAD_OUT, PadOut.MotorRightTrigger, { kind: 'motor', level: 30000, ms: 250 });
    if (at % 4 === 1) send(PAD_OUT, PadOut.HapticLeft, { kind: 'haptic', peak: 4000 + 600 * at });
    if (at % 8 === 1) send(PAD_OUT, PadOut.HapticRight, { kind: 'haptic', peak: at % 16 === 1 ? 2000 : 0 });
    return out;
  };
}
