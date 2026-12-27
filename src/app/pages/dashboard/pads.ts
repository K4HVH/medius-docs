// What the Control tabs offer: the controls the clone declares, a controller's named as it prints them.

import type { Accessor } from 'solid-js';
import type { PickerClass } from './UsagePicker';
import { AXES } from './controls';
import { displayName } from './hex';
import {
  BUTTONS,
  type Caps,
  EFFECT_STRENGTH_MAX,
  type Health,
  INJ_AXIS,
  INJ_BTN,
  INJ_KEY,
  INJ_MEDIA,
  KEYS,
  KEY_LIGHT,
  MEDIA,
  MUTE_MODE_MAX,
  type NamedUsage,
  NO_PAD,
  PAD_AXIS,
  PAD_BTN,
  PAD_FULL,
  PAD_MOTION,
  PAD_OUT,
  PAD_STICK_MAX,
  PAD_STICK_MIN,
  PAD_TOUCH,
  PadAxis,
  PadKind,
  PadMotion,
  PadOut,
  buttonsUpTo,
  hasKeyboard,
  hasMouse,
  hasPad,
  isPadClass,
  isPadHaptic,
  isPadMotor,
  isPadStick,
  isPadTrigger,
  keyLightIds,
  padIds,
  usageName,
} from '../../../dashboard/protocol';

export function createPad(caps: Accessor<Caps | null | undefined>, health: Accessor<Health | null | undefined>) {
  const pad = () => caps()?.pad ?? NO_PAD;
  const kind = () => pad().kind;
  const cloned = () => kind() !== PadKind.None;
  // Its panels show on a clone that has it, and with nothing cloned they say so.
  const offers = (has: (c: Caps) => boolean) => {
    const c = caps();
    return !c || has(c) || !(hasMouse(c) || hasKeyboard(c) || hasPad(c));
  };
  const ids = (cls: number): number[] => (cls === KEY_LIGHT ? keyLightIds(caps()?.keyLights ?? 0n) : padIds(pad(), cls));
  const name = (cls: number, id: number): string => usageName(cls, id, kind());
  const named = (cls: number, of: number[]): NamedUsage[] => of.map((id) => ({ id, name: name(cls, id), group: 'Controller' }));
  // The mouse and keyboard controls the clone declares, or every one while its caps are unread.
  const declared = (cls: number): NamedUsage[] => {
    const c = caps();
    if (cls === INJ_AXIS) return c ? AXES.filter((a) => [c.mouse.hasX, c.mouse.hasY, c.mouse.hasWheel, c.mouse.hasPan][a.id]) : AXES;
    if (cls === INJ_BTN) return c ? buttonsUpTo(c.mouse.nButtons).slice(0, c.mouse.nButtons) : BUTTONS;
    if (cls === INJ_KEY) return !c || c.keyboard.nKeys > 0 ? KEYS : [];
    return !c || c.keyboard.hasConsumer ? MEDIA : [];
  };
  const table = (cls: number): NamedUsage[] => (isPadClass(cls) || cls === KEY_LIGHT ? named(cls, ids(cls)) : declared(cls));
  const axes = () => [
    ...(ids(PAD_AXIS).some((id) => isPadStick(PAD_AXIS, id)) ? ['stick'] : []),
    ...(ids(PAD_AXIS).some((id) => isPadTrigger(PAD_AXIS, id)) ? ['trigger'] : []),
  ];
  const labels = (cls: number) =>
    cls === PAD_AXIS
      ? { label: displayName(axes().join(' or ')), blanketLabel: `Every ${axes().join(' and ')}` }
      : CLASS_LABELS[cls];
  const positions = (cls: number) => (cls === PAD_TOUCH ? named(cls, ids(cls).flatMap((id) => [2 * id + 2, 2 * id + 3])) : []);
  const pickers = (of: number[], every: boolean): PickerClass[] =>
    of
      .map((cls) => ({ value: cls, table: [...table(cls), ...(every ? positions(cls) : [])], hideId: !SHOWS_ID.includes(cls), ...labels(cls) }))
      .filter((c) => c.table.length > 0);
  return {
    kind,
    cloned,
    offersMouse: () => offers(hasMouse),
    offersKeyboard: () => offers(hasKeyboard),
    attached: () => cloned() && health()?.padAttached === true,
    ids,
    table,
    playerLights: (): number => (kind() === PadKind.DualSense ? 5 : 4),
    // Which of 'stick' and 'trigger' the controller has, for labels.
    axes,
    // The axes the controller has on the same stick as `axis`, X first.
    stick: (axis: number): number[] => ids(PAD_AXIS).filter((id) => isPadStick(PAD_AXIS, id) && id >> 1 === axis >> 1),
    // The picker classes among `of` that the device has a control in.
    classes: (of: number[]): PickerClass[] => pickers(of, false),
    // Every control the device has, the fingers' positions among them.
    controls: (first: 'axes' | 'buttons'): PickerClass[] => {
      const order = first === 'axes' ? [INJ_AXIS, INJ_BTN, INJ_KEY, INJ_MEDIA, PAD_AXIS, PAD_BTN] : [INJ_BTN, INJ_AXIS, INJ_KEY, INJ_MEDIA, PAD_BTN, PAD_AXIS];
      return pickers([...order, PAD_MOTION, PAD_TOUCH, PAD_OUT, KEY_LIGHT], true);
    },
    name,
  };
}
// A key is also searched for by its id.
const SHOWS_ID = [INJ_BTN, INJ_KEY, INJ_MEDIA];
const CLASS_LABELS: Record<number, { label: string; blanketLabel: string }> = {
  [INJ_AXIS]: { label: 'Axis', blanketLabel: 'Every axis' },
  [INJ_BTN]: { label: 'Button', blanketLabel: 'Every button' },
  [INJ_KEY]: { label: 'Key', blanketLabel: 'Every key' },
  [INJ_MEDIA]: { label: 'Media', blanketLabel: 'Every media key' },
  [PAD_BTN]: { label: 'Controller button', blanketLabel: 'Every controller button' },
  [PAD_MOTION]: { label: 'Motion sensor', blanketLabel: 'Every motion sensor' },
  [PAD_TOUCH]: { label: 'Finger', blanketLabel: 'Every finger' },
  [PAD_OUT]: { label: 'Controller output', blanketLabel: 'Every controller output' },
  [KEY_LIGHT]: { label: 'Keyboard light', blanketLabel: 'Every keyboard light' },
};
export type Pad = ReturnType<typeof createPad>;

export const touchName = (kind: PadKind): string => (kind === PadKind.Steam ? 'Trackpads' : 'Touchpad');

export const percentOf = (v: number): number => Math.round((v / PAD_FULL) * 100);
// The middle of a finger's range, where its position counts as 0.
const PAD_CENTRE = 0x8000;

// The range a control is shown in, with the conversion to and from the box's units.
export interface ValueSpan {
  min: number;
  max: number;
  // The furthest a typed value goes either way.
  typed: number;
  step: number;
  unit: string;
  // What its field says a level is, where a unit doesn't.
  legend?: string;
  raw: (v: number) => number;
  read: (raw: number) => number;
}

const percent = (min: number, up: number, down: number): ValueSpan => ({
  min,
  max: 100,
  typed: 100,
  step: 5,
  unit: '%',
  raw: (v) => Math.round((v / 100) * (v < 0 ? down : up)),
  read: (raw) => Math.round((raw / (raw < 0 ? down : up)) * 100),
});
const scaled = (min: number, max: number, typed: number, step: number, unit: string, one: number): ValueSpan => ({
  min,
  max,
  typed,
  step,
  unit,
  raw: (v) => Math.round(v * one),
  read: (raw) => raw / one,
});
const plain = (max: number): ValueSpan => scaled(0, max, max, 1, '', 1);
const STICK = percent(-100, PAD_STICK_MAX, -PAD_STICK_MIN);
const LEVEL = percent(0, PAD_FULL, PAD_FULL);
const SAMPLE = percent(0, -PAD_STICK_MIN, -PAD_STICK_MIN);
const GYRO = scaled(-500, 500, 2000, 5, ' °/s', 1000);
const ACCEL = scaled(-2, 2, 8, 0.05, ' g', 1_000_000);
// A finger's position is measured from the edge, and the box weighs it from the centre. The exact centre reads 1, since a level or value of 0 is refused.
const PLACE: ValueSpan = {
  min: 0,
  max: 100,
  typed: 100,
  step: 5,
  unit: '%',
  raw: (v) => Math.round((v / 100) * PAD_FULL) - PAD_CENTRE || 1,
  read: (raw) => percentOf(raw + PAD_CENTRE),
};
const PLAYER_MASK = 0x1f;
const COUNTS = scaled(-32767, 32767, 32767, 1, ' counts', 1);

// An output spans its number: an effect's strength, a colour's brightest part, a light's byte.
export function valueSpan(cls: number, id: number): ValueSpan {
  if (cls === INJ_AXIS) return COUNTS;
  if (cls === PAD_MOTION) return id < PadMotion.AccelX ? GYRO : ACCEL;
  if (cls === PAD_TOUCH) return PLACE;
  if (isPadStick(cls, id)) return STICK;
  if (cls !== PAD_OUT || isPadMotor(cls, id)) return LEVEL;
  if (isPadHaptic(cls, id)) return SAMPLE;
  if (id === PadOut.LightMute) return { ...plain(MUTE_MODE_MAX), legend: '1 on, 2 pulsing' };
  if (id === PadOut.LightPlayer) return { ...plain(PLAYER_MASK), legend: 'lights add 1, 2, 4, 8, 16' };
  return plain(id === PadOut.EffectLeft || id === PadOut.EffectRight ? EFFECT_STRENGTH_MAX : 0xff);
}
// The level a control's fields start on: half way from rest, or any one of the player lights.
export const firstLevel = (cls: number, id: number): number => {
  if (cls === PAD_TOUCH) return 75;
  return cls === PAD_OUT && id === PadOut.LightPlayer ? 1 : Math.max(1, Math.round(valueSpan(cls, id).max / 2));
};
// The lowest level or value a field takes.
export const lowest = (s: ValueSpan): number => (s.min < 0 ? -s.typed : s.raw(0) === 0 ? 1 : 0);
export const unitLabel = (name: string, s: ValueSpan): string => {
  const of = s.legend ?? s.unit.trim();
  return of ? `${name} (${of})` : name;
};
export const spanDigits = (s: ValueSpan): number => (s.step < 1 ? 2 : 0);

export const stickName = (axis: number): string => (axis <= PadAxis.LeftY ? 'Left stick' : 'Right stick');
// A controller with one axis of a stick gets that axis in the name.
export const stickLabel = (axes: number[]): string =>
  axes.length > 1 ? stickName(axes[0]) : `${stickName(axes[0])} ${axes[0] % 2 ? 'Y' : 'X'}`;

export const spanText = (s: ValueSpan, v: number): string => `${Number(v.toFixed(2))}${s.unit}`;
export const valueText = (cls: number, id: number, raw: number): string => {
  const s = valueSpan(cls, id);
  return spanText(s, s.read(raw));
};
// Where a level fires. A finger's position fires on the side of the centre its level is on.
export const pastText = (cls: number, id: number, level: number): string =>
  `${cls === PAD_TOUCH ? (level < 0 ? 'under' : 'over') : 'past'} ${valueText(cls, id, level)}`;
