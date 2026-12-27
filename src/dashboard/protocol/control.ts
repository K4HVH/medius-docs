// The controls of a device (§3.16) by kind, and the two frames that set a value on one: MOVE for a controller's
// sticks, triggers, sensors and fingers (§3.1), OUTPUT for its motors, effects and lights and a keyboard's
// lights (§3.17).

import {
  CONTROL_ID_ANY,
  INJ_AXIS,
  INJ_BTN,
  INJ_KEY,
  INJ_MEDIA,
  KEY_LIGHT,
  KEY_LIGHT_MAX,
  MOTION_ACCEL,
  MOTION_FIRST_FINGER,
  MOTION_GYRO,
  MOTION_LEFT_STICK,
  MOTION_LEFT_TRIGGER,
  MOTION_RIGHT_STICK,
  MOTION_RIGHT_TRIGGER,
  MOTION_SECOND_FINGER,
  OUTPUT_RELEASE,
  OUTPUT_SET,
  PAD_AXIS,
  PAD_BTN,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
} from './opcode';
import { PAD_FULL, PadAxis, PadEffect, PadMotion, PadOut, PadTouch, isPadButton } from './pad';

// A switch is down or up, a value stands until it changes, a motion is counts in one report.
export type ControlKind = 'switch' | 'value' | 'motion';

// Null for an id that names no control. A whole-class id has the kind of the switches it covers. An output is a value
// whatever it carries: a colour's brightest part, an effect's strength.
export function controlKind(cls: number, id: number): ControlKind | null {
  switch (cls) {
    case INJ_BTN:
      return id === CONTROL_ID_ANY || id < 16 ? 'switch' : null;
    case INJ_KEY:
      return id === CONTROL_ID_ANY || id <= 0xff ? 'switch' : null;
    case INJ_MEDIA:
      return 'switch';
    case INJ_AXIS:
      return id <= 3 ? 'motion' : null;
    case PAD_BTN:
      return id === CONTROL_ID_ANY || isPadButton(id) ? 'switch' : null;
    case PAD_AXIS:
      return id <= PadAxis.RightTrigger ? 'value' : null;
    case PAD_MOTION:
      return id <= PadMotion.AccelZ ? 'value' : null;
    case PAD_TOUCH:
      if (id === CONTROL_ID_ANY || id <= PadTouch.Second) return 'switch';
      return id <= PadTouch.SecondY ? 'value' : null;
    case PAD_OUT:
      return id <= PadOut.LightGuide ? 'value' : null;
    case KEY_LIGHT:
      return id === CONTROL_ID_ANY || (id >= 1 && id <= KEY_LIGHT_MAX) ? 'switch' : null;
    default:
      return null;
  }
}

// One MOVE to a controller: the motion and its fields in wire order. A finger's are its position; 0 hands any
// other control back to the controller.
export interface PadMove {
  motion: number;
  values: number[];
}

const FIELDS: Record<number, number> = {
  [MOTION_LEFT_STICK]: 2,
  [MOTION_RIGHT_STICK]: 2,
  [MOTION_LEFT_TRIGGER]: 1,
  [MOTION_RIGHT_TRIGGER]: 1,
  [MOTION_GYRO]: 3,
  [MOTION_ACCEL]: 3,
  [MOTION_FIRST_FINGER]: 2,
  [MOTION_SECOND_FINGER]: 2,
};

export const isFingerMotion = (motion: number): boolean => motion === MOTION_FIRST_FINGER || motion === MOTION_SECOND_FINGER;

// The motion that moves a control, and which of its fields the control is; null for one MOVE doesn't take.
export function padMotionOf(cls: number, id: number): { motion: number; field: number } | null {
  if (cls === PAD_AXIS) {
    if (id <= PadAxis.RightY) return { motion: id <= PadAxis.LeftY ? MOTION_LEFT_STICK : MOTION_RIGHT_STICK, field: id & 1 };
    if (id === PadAxis.LeftTrigger) return { motion: MOTION_LEFT_TRIGGER, field: 0 };
    return id === PadAxis.RightTrigger ? { motion: MOTION_RIGHT_TRIGGER, field: 0 } : null;
  }
  if (cls === PAD_MOTION && id <= PadMotion.AccelZ) return { motion: id < 3 ? MOTION_GYRO : MOTION_ACCEL, field: id % 3 };
  if (cls === PAD_TOUCH && id <= PadTouch.Second) return { motion: id === PadTouch.First ? MOTION_FIRST_FINGER : MOTION_SECOND_FINGER, field: 0 };
  return null;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(v || 0)));

// How many fields a controller's motion has, 0 for any other.
export const padMoveFields = (motion: number): number => FIELDS[motion] ?? 0;

export const padMoveFits = (m: PadMove): boolean => m.values.length > 0 && padMoveFields(m.motion) === m.values.length;

// Bytes of [motion u8][fields].
export const padMoveLen = (m: PadMove): number => 1 + (isFingerMotion(m.motion) ? 2 : 4) * m.values.length;

export function putPadMove(view: DataView, off: number, m: PadMove): number {
  view.setUint8(off++, m.motion);
  const sensor = m.motion === MOTION_GYRO || m.motion === MOTION_ACCEL;
  for (const v of m.values) {
    if (isFingerMotion(m.motion)) {
      view.setUint16(off, clamp(v, 0, PAD_FULL), true);
      off += 2;
    } else {
      view.setInt32(off, sensor ? clamp(v, -0x80000000, 0x7fffffff) : clamp(v, -PAD_FULL, PAD_FULL), true);
      off += 4;
    }
  }
  return off;
}

export type OutputValue =
  | { kind: 'motor'; level: number }
  | { kind: 'effect'; type: PadEffect; start: number; end: number; strength: number; hz: number }
  | { kind: 'colour'; r: number; g: number; b: number }
  // The player lights' mask, the mute light's mode, or the guide light's brightness.
  | { kind: 'light'; level: number }
  | { kind: 'key'; on: boolean };

// One OUTPUT: `value` null releases the control, and the device is back to what the game set.
export interface Output {
  cls: number;
  id: number;
  value: OutputValue | null;
}

// The value an output takes, or null for a control that has none: a haptic plays the game's audio.
export function outputKind(cls: number, id: number): OutputValue['kind'] | null {
  if (cls === KEY_LIGHT) return id >= 1 && id <= KEY_LIGHT_MAX ? 'key' : null;
  if (cls !== PAD_OUT) return null;
  if (id <= PadOut.MotorRightTrigger) return 'motor';
  if (id === PadOut.EffectLeft || id === PadOut.EffectRight) return 'effect';
  if (id === PadOut.LightColour) return 'colour';
  return id >= PadOut.LightPlayer && id <= PadOut.LightGuide ? 'light' : null;
}

export const EFFECT_ZONE_MAX = 9;
export const EFFECT_STRENGTH_MAX = 8;
// The first and last zones a weapon effect's pull can span.
export const WEAPON_ZONE_MIN = 2;
export const WEAPON_ZONE_MAX = 8;
export const MUTE_MODE_MAX = 2;

const within = (v: number, min: number, max: number) => Number.isInteger(v) && v >= min && v <= max;

function effectFits(e: OutputValue & { kind: 'effect' }): boolean {
  if (e.type === PadEffect.Off) return true;
  if (e.type > PadEffect.Vibration || !within(e.strength, 1, EFFECT_STRENGTH_MAX)) return false;
  if (e.type === PadEffect.Weapon) return within(e.start, WEAPON_ZONE_MIN, WEAPON_ZONE_MAX) && within(e.end, e.start + 1, WEAPON_ZONE_MAX);
  if (!within(e.start, 0, EFFECT_ZONE_MAX) || !within(e.end, e.start, EFFECT_ZONE_MAX)) return false;
  return e.type !== PadEffect.Vibration || within(e.hz, 1, 255);
}

// Whether the box takes the frame.
export function outputFits(o: Output): boolean {
  const kind = outputKind(o.cls, o.id);
  if (kind === null || (o.value && o.value.kind !== kind)) return false;
  if (o.value?.kind === 'effect') return effectFits(o.value);
  if (o.value?.kind === 'light' && o.id === PadOut.LightMute) return within(o.value.level, 0, MUTE_MODE_MAX);
  return true;
}

function outputData(v: OutputValue): number[] {
  const byte = (n: number) => clamp(n, 0, 0xff);
  switch (v.kind) {
    case 'motor': {
      const level = clamp(v.level, 0, PAD_FULL);
      return [level & 0xff, level >> 8];
    }
    case 'effect':
      return v.type === PadEffect.Off
        ? [0, 0, 0, 0, 0]
        : [v.type, v.start, v.end, v.strength, v.type === PadEffect.Vibration ? v.hz : 0];
    case 'colour':
      return [byte(v.r), byte(v.g), byte(v.b)];
    case 'light':
      return [byte(v.level)];
    case 'key':
      return [v.on ? 1 : 0];
  }
}

// OUTPUT (§3.17), and one of a clip tick's: [class u8][id u16 LE][action u8][data]. Null when the box would refuse it.
export function outputPayload(o: Output): Uint8Array | null {
  if (!outputFits(o)) return null;
  const head = [o.cls, o.id & 0xff, (o.id >> 8) & 0xff, o.value ? OUTPUT_SET : OUTPUT_RELEASE];
  return new Uint8Array([...head, ...(o.value ? outputData(o.value) : [])]);
}

export enum KeyLight {
  NumLock = 1,
  CapsLock = 2,
  ScrollLock = 3,
  Compose = 4,
  Kana = 5,
}

const KEY_LIGHT_NAMES: Record<KeyLight, string> = {
  [KeyLight.NumLock]: 'Num Lock light',
  [KeyLight.CapsLock]: 'Caps Lock light',
  [KeyLight.ScrollLock]: 'Scroll Lock light',
  [KeyLight.Compose]: 'Compose light',
  [KeyLight.Kana]: 'Kana light',
};

export const keyLightName = (id: number): string => KEY_LIGHT_NAMES[id as KeyLight] ?? `Light 0x${id.toString(16).padStart(2, '0')}`;

// The LED usages a RESP(CAPS) key_lights mask has, 1 to 63.
export const keyLightIds = (mask: bigint): number[] =>
  Array.from({ length: KEY_LIGHT_MAX }, (_, i) => i + 1).filter((id) => ((mask >> BigInt(id)) & 1n) === 1n);
