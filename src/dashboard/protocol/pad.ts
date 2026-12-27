// Controllers (§3.16): the controls one has, their names on that kind of controller, and the values they carry.

import { PAD_AXIS, PAD_BTN, PAD_MOTION, PAD_OUT, PAD_TOUCH } from './opcode';

// RESP(CAPS) pad_kind (§4.4).
export enum PadKind {
  None = 0,
  Gip = 1, // Xbox One, Xbox Series and licensed controllers
  XInput = 2, // Xbox 360, and controllers in that mode
  DualSense = 3, // DualSense and DualSense Edge
  Ds4 = 4,
  SwitchPro = 5,
  Steam = 6,
  Generic = 7, // a HID Joystick or Game Pad collection
}

// A kind this build doesn't know still has every control its masks name, so it reads as Generic.
export function padKindFromU8(v: number): PadKind {
  return v >= PadKind.None && v <= PadKind.Generic ? (v as PadKind) : PadKind.Generic;
}

const KIND_LABELS: Record<PadKind, string> = {
  [PadKind.None]: 'None',
  [PadKind.Gip]: 'Xbox One or Series',
  [PadKind.XInput]: 'Xbox 360',
  [PadKind.DualSense]: 'DualSense',
  [PadKind.Ds4]: 'DualShock 4',
  [PadKind.SwitchPro]: 'Switch Pro',
  [PadKind.Steam]: 'Steam Controller',
  [PadKind.Generic]: 'Generic',
};
export const padKindLabel = (k: PadKind): string => KIND_LABELS[k];

export enum PadButton {
  South = 0,
  East = 1,
  West = 2,
  North = 3,
  Back = 4,
  Guide = 5,
  Start = 6,
  LeftStick = 7,
  RightStick = 8,
  LeftShoulder = 9,
  RightShoulder = 10,
  DpadUp = 11,
  DpadDown = 12,
  DpadLeft = 13,
  DpadRight = 14,
  Misc1 = 15,
  RightPaddle1 = 16,
  LeftPaddle1 = 17,
  RightPaddle2 = 18,
  LeftPaddle2 = 19,
  Touchpad = 20,
  Misc2 = 21,
  Misc3 = 22,
  Misc4 = 23,
  Misc5 = 24,
  Misc6 = 25,
}
// Ids 32-63 are a generic controller's buttons 1-32.
const PAD_GENERIC_BASE = 32;
const PAD_BUTTON_END = 64;

export enum PadAxis {
  LeftX = 0,
  LeftY = 1,
  RightX = 2,
  RightY = 3,
  LeftTrigger = 4,
  RightTrigger = 5,
}

export enum PadMotion {
  GyroX = 0, // thousandths of a degree a second
  GyroY = 1,
  GyroZ = 2,
  AccelX = 3, // millionths of g
  AccelY = 4,
  AccelZ = 5,
}

export enum PadTouch {
  First = 0,
  Second = 1,
  // A finger's position: its offset from the touchpad's centre, 0 while it's up.
  FirstX = 2,
  FirstY = 3,
  SecondX = 4,
  SecondY = 5,
}

export enum PadOut {
  MotorLow = 0,
  MotorHigh = 1,
  MotorLeftTrigger = 2,
  MotorRightTrigger = 3,
  HapticLeft = 4,
  HapticRight = 5,
  EffectLeft = 6,
  EffectRight = 7,
  LightColour = 8,
  LightPlayer = 9,
  LightMute = 10,
  LightGuide = 11,
}

export const PAD_STICK_MIN = -32768;
export const PAD_STICK_MAX = 32767;
// A full trigger, a motor at full strength, and the far edge of a touchpad.
export const PAD_FULL = 65535;

// 26 to 31 and everything past 63 name no button.
export const isPadButton = (id: number): boolean => id <= PadButton.Misc6 || (id >= PAD_GENERIC_BASE && id < PAD_BUTTON_END);
export const isPadClass = (cls: number): boolean => cls >= PAD_BTN && cls <= PAD_OUT;
export const isPadStick = (cls: number, id: number): boolean => cls === PAD_AXIS && id <= PadAxis.RightY;
export const isPadTrigger = (cls: number, id: number): boolean =>
  cls === PAD_AXIS && (id === PadAxis.LeftTrigger || id === PadAxis.RightTrigger);
export const isPadMotor = (cls: number, id: number): boolean => cls === PAD_OUT && id <= PadOut.MotorRightTrigger;
export const isPadHaptic = (cls: number, id: number): boolean =>
  cls === PAD_OUT && (id === PadOut.HapticLeft || id === PadOut.HapticRight);

// The controller part of RESP(CAPS) (§4.4), one bit per id, where a finger's bit covers its position ids too.
// `buttons` is 64 bits wide, past what a number's bitwise operators reach.
export interface PadCaps {
  kind: PadKind;
  buttons: bigint;
  axes: number;
  motion: number;
  touch: number;
  out: number;
}

export const NO_PAD: PadCaps = { kind: PadKind.None, buttons: 0n, axes: 0, motion: 0, touch: 0, out: 0 };

export function padHas(p: PadCaps, cls: number, id: number): boolean {
  if (cls === PAD_BTN) return isPadButton(id) && ((p.buttons >> BigInt(id)) & 1n) === 1n;
  if (cls === PAD_TOUCH) return id <= PadTouch.SecondY && ((p.touch >> (id < 2 ? id : (id >> 1) - 1)) & 1) === 1;
  const mask = cls === PAD_AXIS ? p.axes : cls === PAD_MOTION ? p.motion : cls === PAD_OUT ? p.out : 0;
  return id < 16 && ((mask >> id) & 1) === 1;
}

// The ids of one class the controller has. PAD_TOUCH lists the fingers alone, not their position ids.
export function padIds(p: PadCaps, cls: number): number[] {
  const length = cls === PAD_TOUCH ? PadTouch.FirstX : PAD_BUTTON_END;
  return Array.from({ length }, (_, id) => id).filter((id) => padHas(p, cls, id));
}

const BUTTON_NAMES: Record<PadButton, string> = {
  [PadButton.South]: 'South',
  [PadButton.East]: 'East',
  [PadButton.West]: 'West',
  [PadButton.North]: 'North',
  [PadButton.Back]: 'Back',
  [PadButton.Guide]: 'Guide',
  [PadButton.Start]: 'Start',
  [PadButton.LeftStick]: 'Left stick click',
  [PadButton.RightStick]: 'Right stick click',
  [PadButton.LeftShoulder]: 'Left shoulder',
  [PadButton.RightShoulder]: 'Right shoulder',
  [PadButton.DpadUp]: 'D-pad up',
  [PadButton.DpadDown]: 'D-pad down',
  [PadButton.DpadLeft]: 'D-pad left',
  [PadButton.DpadRight]: 'D-pad right',
  [PadButton.Misc1]: 'Misc 1',
  [PadButton.RightPaddle1]: 'Right paddle 1',
  [PadButton.LeftPaddle1]: 'Left paddle 1',
  [PadButton.RightPaddle2]: 'Right paddle 2',
  [PadButton.LeftPaddle2]: 'Left paddle 2',
  [PadButton.Touchpad]: 'Touchpad',
  [PadButton.Misc2]: 'Misc 2',
  [PadButton.Misc3]: 'Misc 3',
  [PadButton.Misc4]: 'Misc 4',
  [PadButton.Misc5]: 'Misc 5',
  [PadButton.Misc6]: 'Misc 6',
};

// What each controller prints on its buttons, where that differs from BUTTON_NAMES.
const face = (south: string, east: string, west: string, north: string) => ({
  [PadButton.South]: south,
  [PadButton.East]: east,
  [PadButton.West]: west,
  [PadButton.North]: north,
});
const shoulders = (left: string, right: string) => ({
  [PadButton.LeftShoulder]: left,
  [PadButton.RightShoulder]: right,
});
const XBOX = { ...face('A', 'B', 'X', 'Y'), ...shoulders('LB', 'RB'), [PadButton.Guide]: 'Xbox' };
const SONY = {
  ...face('Cross', 'Circle', 'Square', 'Triangle'),
  ...shoulders('L1', 'R1'),
  [PadButton.Guide]: 'PS',
  [PadButton.Start]: 'Options',
};
const PRINTED: Partial<Record<PadKind, Partial<Record<PadButton, string>>>> = {
  [PadKind.Gip]: { ...XBOX, [PadButton.Back]: 'View', [PadButton.Start]: 'Menu', [PadButton.Misc1]: 'Share' },
  [PadKind.XInput]: XBOX,
  [PadKind.DualSense]: { ...SONY, [PadButton.Back]: 'Create', [PadButton.Misc1]: 'Mute' },
  [PadKind.Ds4]: { ...SONY, [PadButton.Back]: 'Share' },
  // Ids name positions, and a Switch controller prints B at the bottom and A on the right.
  [PadKind.SwitchPro]: {
    ...face('B', 'A', 'Y', 'X'),
    ...shoulders('L', 'R'),
    [PadButton.Back]: 'Minus',
    [PadButton.Guide]: 'Home',
    [PadButton.Start]: 'Plus',
    [PadButton.Misc1]: 'Capture',
  },
  [PadKind.Steam]: { ...face('A', 'B', 'X', 'Y'), [PadButton.Guide]: 'Steam' },
};

export function padButtonName(kind: PadKind, id: number): string {
  if (id >= PAD_GENERIC_BASE && id < PAD_BUTTON_END) return `Button ${id - PAD_GENERIC_BASE + 1}`;
  return PRINTED[kind]?.[id as PadButton] ?? BUTTON_NAMES[id as PadButton] ?? `Controller button ${id}`;
}

const AXIS_NAMES = ['Left stick X', 'Left stick Y', 'Right stick X', 'Right stick Y', 'Left trigger', 'Right trigger'];
const MOTION_NAMES = ['Gyro X', 'Gyro Y', 'Gyro Z', 'Accelerometer X', 'Accelerometer Y', 'Accelerometer Z'];
const OUT_NAMES = [
  'Heavy motor',
  'Light motor',
  'Left trigger motor',
  'Right trigger motor',
  'Left haptic',
  'Right haptic',
  'Left trigger effect',
  'Right trigger effect',
  'Light colour',
  'Player lights',
  'Mute light',
  'Guide light',
];

function padFingerName(kind: PadKind, id: number): string {
  if (kind === PadKind.Steam) return id === 0 ? 'Left trackpad' : 'Right trackpad';
  return id === 0 ? 'First finger' : 'Second finger';
}

// The name of one control, or its number for an id its class doesn't define.
export function padControlName(kind: PadKind, cls: number, id: number): string {
  if (cls === PAD_BTN) return padButtonName(kind, id);
  if (cls === PAD_TOUCH && id <= PadTouch.Second) return padFingerName(kind, id);
  if (cls === PAD_TOUCH && id <= PadTouch.SecondY) return `${padFingerName(kind, (id >> 1) - 1)} ${id & 1 ? 'Y' : 'X'}`;
  const names = cls === PAD_AXIS ? AXIS_NAMES : cls === PAD_MOTION ? MOTION_NAMES : cls === PAD_OUT ? OUT_NAMES : [];
  return names[id] ?? `0x${id.toString(16)}`;
}

export enum PadEffect {
  Off = 0,
  Feedback = 1,
  Weapon = 2,
  Vibration = 3,
  Other = 255,
}

export function padEffectFromU8(v: number): PadEffect {
  return v <= PadEffect.Vibration ? (v as PadEffect) : PadEffect.Other;
}

// A motor's `ms` when the level lasts until the game changes it.
export const PAD_UNTIL_CHANGED = 0xffff;

// What a PAD_EVENT carries (§4.19), native values before locks, transforms and injection.
export type PadValue =
  | { kind: 'axes'; lx: number; ly: number; rx: number; ry: number; lt: number; rt: number }
  | { kind: 'motion'; gyro: [number, number, number]; accel: [number, number, number] }
  | { kind: 'finger'; down: boolean; x: number; y: number }
  | { kind: 'motor'; level: number; ms: number }
  | { kind: 'haptic'; peak: number }
  // The trigger's travel is ten zones, 0 at rest; `effect` is the 11 bytes the game wrote.
  | { kind: 'effect'; type: PadEffect; start: number; end: number; strength: number; hz: number; effect: Uint8Array }
  | { kind: 'colour'; r: number; g: number; b: number }
  // A mask of the player lights, the mute light's mode, or the guide light's brightness.
  | { kind: 'light'; level: number };
