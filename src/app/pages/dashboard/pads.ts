// The cloned game pad and a keyboard's lights, as the Control tabs offer them: only what the device has, a pad's
// controls named as they are printed on that pad.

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
  // A clone that is only a pad gets no mouse or keyboard controls.
  const besides = (has: (c: Caps) => boolean) => !cloned() || has(caps()!);
  const ids = (cls: number): number[] => (cls === KEY_LIGHT ? keyLightIds(caps()?.keyLights ?? 0n) : padIds(pad(), cls));
  const name = (cls: number, id: number): string => usageName(cls, id, kind());
  const table = (cls: number): NamedUsage[] => ids(cls).map((id) => ({ id, name: name(cls, id), group: 'Game pad' }));
  const axes = () => [
    ...(ids(PAD_AXIS).some((id) => isPadStick(PAD_AXIS, id)) ? ['stick'] : []),
    ...(ids(PAD_AXIS).some((id) => isPadTrigger(PAD_AXIS, id)) ? ['trigger'] : []),
  ];
  const outputs = () => [
    ...(ids(PAD_OUT).some((id) => isPadMotor(PAD_OUT, id)) ? ['motor'] : []),
    ...(ids(PAD_OUT).some((id) => isPadHaptic(PAD_OUT, id)) ? ['haptic actuator'] : []),
  ];
  const labels = (cls: number) => {
    const has = cls === PAD_AXIS ? axes() : cls === PAD_OUT ? outputs() : null;
    return has ? { label: displayName(has.join(' or ')), blanketLabel: `Every ${has.join(' and ')}` } : CLASS_LABELS[cls];
  };
  return {
    kind,
    cloned,
    offersMouse: () => besides(hasMouse),
    offersKeyboard: () => besides(hasKeyboard),
    // The named buttons, and each further one the clone declares.
    buttons: (): NamedUsage[] => buttonsUpTo(caps()?.mouse?.nButtons ?? 0),
    // The mouse and keyboard controls the clone declares, or every one while its caps are unread.
    declared: (cls: number): NamedUsage[] => {
      const c = caps();
      if (cls === INJ_AXIS) return c ? AXES.filter((a) => [c.mouse.hasX, c.mouse.hasY, c.mouse.hasWheel, c.mouse.hasPan][a.id]) : AXES;
      if (cls === INJ_BTN) return c ? buttonsUpTo(c.mouse.nButtons).slice(0, c.mouse.nButtons) : BUTTONS;
      if (cls === INJ_KEY) return !c || c.keyboard.nKeys > 0 ? KEYS : [];
      return !c || c.keyboard.hasConsumer ? MEDIA : [];
    },
    attached: () => cloned() && health()?.padAttached === true,
    ids,
    table,
    playerLights: (): number => (kind() === PadKind.DualSense ? 5 : 4),
    // What the pad has of sticks and triggers, singular.
    axes,
    // The axes the pad has of the stick an axis belongs to, X first.
    stick: (axis: number): number[] => ids(PAD_AXIS).filter((id) => isPadStick(PAD_AXIS, id) && id >> 1 === axis >> 1),
    // The picker classes among `of` that the device has a control in.
    classes: (of: number[]): PickerClass[] =>
      of.map((cls) => ({ value: cls, table: table(cls), hideId: true, ...labels(cls) })).filter((c) => c.table.length > 0),
    // Every control `takes` accepts, a finger's position among them.
    controls: (takes: (cls: number, id: number) => boolean): PickerClass[] =>
      [PAD_BTN, PAD_AXIS, PAD_MOTION, PAD_TOUCH, PAD_OUT, KEY_LIGHT]
        .map((cls) => {
          const all = cls === PAD_TOUCH ? [...ids(cls), ...ids(cls).flatMap((id) => [2 * id + 2, 2 * id + 3])] : ids(cls);
          const table = all.filter((id) => takes(cls, id)).map((id) => ({ id, name: name(cls, id), group: 'Game pad' }));
          return { value: cls, table, hideId: true, ...(cls === PAD_OUT ? { label: 'Game output' } : labels(cls)) };
        })
        .filter((c) => c.table.length > 0),
    name,
  };
}
const CLASS_LABELS: Record<number, { label: string; blanketLabel: string }> = {
  [PAD_BTN]: { label: 'Pad button', blanketLabel: 'Every pad button' },
  [PAD_MOTION]: { label: 'Motion', blanketLabel: 'Every motion axis' },
  [PAD_TOUCH]: { label: 'Finger', blanketLabel: 'Every finger' },
  [KEY_LIGHT]: { label: 'Keyboard light', blanketLabel: 'Every keyboard light' },
};
export type Pad = ReturnType<typeof createPad>;

export const touchName = (kind: PadKind): string => (kind === PadKind.Steam ? 'Trackpads' : 'Touchpad');

// The span a control's number covers, in the unit it reads in, and that unit in the box's units.
export interface ValueSpan {
  min: number;
  max: number;
  // The furthest a typed value goes either way.
  typed: number;
  step: number;
  unit: string;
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
const COUNTS = scaled(-32767, 32767, 32767, 1, ' counts', 1);

// A pad output's number is what CLIP_TRIGGER compares: an effect's strength, a colour's brightest part, a
// light's byte.
export function valueSpan(cls: number, id: number): ValueSpan {
  if (cls === INJ_AXIS) return COUNTS;
  if (cls === PAD_MOTION) return id < PadMotion.AccelX ? GYRO : ACCEL;
  if (cls === PAD_TOUCH || isPadStick(cls, id)) return STICK;
  if (cls !== PAD_OUT || isPadMotor(cls, id)) return LEVEL;
  if (isPadHaptic(cls, id)) return SAMPLE;
  if (id === PadOut.LightMute) return plain(MUTE_MODE_MAX);
  return plain(id === PadOut.EffectLeft || id === PadOut.EffectRight ? EFFECT_STRENGTH_MAX : 0xff);
}
export const unitLabel = (name: string, s: ValueSpan): string => (s.unit ? `${name} (${s.unit.trim()})` : name);
export const spanDigits = (s: ValueSpan): number => (s.step < 1 ? 2 : 0);

export const percentOf = (v: number): number => Math.round((v / PAD_FULL) * 100);
export const stickName = (axis: number): string => (axis <= PadAxis.LeftY ? 'Left stick' : 'Right stick');
// A stick by the axes the pad has of it: a lone one is named.
export const stickLabel = (axes: number[]): string =>
  axes.length > 1 ? stickName(axes[0]) : `${stickName(axes[0])} ${axes[0] % 2 ? 'Y' : 'X'}`;

export const spanText = (s: ValueSpan, v: number): string => `${Number(v.toFixed(2))}${s.unit}`;
export const valueText = (cls: number, id: number, raw: number): string => {
  const s = valueSpan(cls, id);
  return spanText(s, s.read(raw));
};
