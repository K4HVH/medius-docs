// What the PC tells the device to do, in words: a motor's level, a trigger effect, a light.

import {
  EFFECT_STRENGTH_MAX,
  EFFECT_ZONE_MAX,
  type OutputValue,
  PAD_FULL,
  PadEffect,
  PadOut,
  WEAPON_ZONE_MAX,
  WEAPON_ZONE_MIN,
  outputKind,
} from '../../../dashboard/protocol';

export const EFFECT_NAMES: Record<PadEffect, string> = {
  [PadEffect.Off]: 'Off',
  [PadEffect.Feedback]: 'Feedback',
  [PadEffect.Weapon]: 'Weapon',
  [PadEffect.Vibration]: 'Vibration',
  [PadEffect.Other]: 'Other',
};
export const MUTE_NAMES = ['Off', 'On', 'Pulsing'];

export const colourText = (v: { r: number; g: number; b: number }): string =>
  `#${[v.r, v.g, v.b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;

export const colourOf = (hex: string): { r: number; g: number; b: number } => {
  const n = parseInt(hex.slice(1), 16);
  return { r: n >> 16, g: (n >> 8) & 0xff, b: n & 0xff };
};

type Effect = OutputValue & { kind: 'effect' };
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

// The nearest effect of that type the box takes.
export function fitEffect(v: Effect): Effect {
  const [first, last, gap] = v.type === PadEffect.Weapon ? [WEAPON_ZONE_MIN, WEAPON_ZONE_MAX, 1] : [0, EFFECT_ZONE_MAX, 0];
  const start = clamp(v.start, first, last - gap);
  return {
    ...v,
    start,
    end: clamp(v.end, start + gap, last),
    strength: clamp(v.strength, 1, EFFECT_STRENGTH_MAX),
    hz: clamp(v.hz, 1, 255),
  };
}

export const firstEffect = (): Effect => ({ kind: 'effect', type: PadEffect.Feedback, start: 3, end: 7, strength: 5, hz: 30 });

// What an output's fields start on.
export function firstOutput(cls: number, id: number): OutputValue {
  switch (outputKind(cls, id)) {
    case 'effect':
      return firstEffect();
    case 'colour':
      return { kind: 'colour', r: 0, g: 64, b: 255 };
    case 'light':
      return { kind: 'light', level: id === PadOut.LightGuide ? 0xff : 1 };
    case 'key':
      return { kind: 'key', on: true };
    default:
      return { kind: 'motor', level: Math.round(PAD_FULL / 2) };
  }
}

export function lightText(id: number, level: number): string {
  if (id === PadOut.LightMute) return MUTE_NAMES[level] ?? `Mode ${level}`;
  if (id === PadOut.LightGuide) return level ? `Brightness ${level}` : 'Off';
  const lit = Array.from({ length: 8 }, (_, i) => i + 1).filter((n) => (level >> (n - 1)) & 1);
  return lit.length ? `${lit.join(', ')} on` : 'Off';
}

export function effectText(v: { type: PadEffect; start: number; end: number; strength: number; hz: number }): string {
  if (v.type === PadEffect.Off) return EFFECT_NAMES[v.type];
  const zones = v.start === v.end ? `zone ${v.start}` : `zones ${v.start} to ${v.end}`;
  return `${EFFECT_NAMES[v.type]}, ${zones}, strength ${v.strength}/8${v.type === PadEffect.Vibration ? `, ${v.hz} Hz` : ''}`;
}

export function outputText(id: number, v: OutputValue): string {
  switch (v.kind) {
    case 'motor':
      return `${Math.round((v.level / PAD_FULL) * 100)}%`;
    case 'effect':
      return effectText(v);
    case 'colour':
      return colourText(v);
    case 'light':
      return lightText(id, v.level);
    case 'key':
      return v.on ? 'On' : 'Off';
  }
}
