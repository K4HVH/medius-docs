// The dev server's box: what a page's frames leave in it.
import { describe, it, expect } from 'vitest';
import FIXTURE from '../fixtures/pad_v12.json';
import { BoxState, SILENCE_MS } from '../../src/dev/boxState';
import {
  Action,
  CLIP_SET_LOOP,
  CatchClass,
  ClipOp,
  type Caps,
  Direction,
  FrameType,
  LOCK_ID_ALL,
  LockClass,
  MOTION_FIRST_FINGER,
  MOTION_LEFT_STICK,
  PAD_BTN,
  PAD_OUT,
  PadKind,
  PadOut,
  injectPayload,
  lockPayload,
  outputPayload,
  padMovePayload,
} from '../../src/dashboard/protocol';

const bytes = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (b) => parseInt(b, 16));

const caps = (out: number, buttons: bigint): Caps => ({
  mouse: { nButtons: 5, hasX: true, hasY: true, hasWheel: true, hasPan: true, hasReportId: false, nHid: 1 },
  keyboard: { nKeys: 104, nkro: true, hasConsumer: true, hasSystem: false, hasReportId: true },
  mouseChangeDriven: false,
  kbdChangeDriven: true,
  keyLights: 0b1110n,
  pad: { kind: PadKind.Steam, buttons, axes: 0x3f, motion: 0x3f, touch: 0x3, out },
});
const motor = (id: number, level: number) => outputPayload({ cls: PAD_OUT, id, value: { kind: 'motor', level } })!;
const everything = () => new BoxState(caps(0xfff, (1n << 64n) - 1n));
const snapshot = (s: BoxState) => ({
  health: s.health(),
  moved: [...s.moved],
  outputs: [...s.outputs],
  usages: s.usages(),
  locks: s.locks(),
  catch: s.catchState({ offsetUs: 0, ratePpb: 0, delayUs: 0, ageMs: 0 }),
  transforms: s.transforms(),
  clip: s.clip(),
  triggers: s.clipTriggers(),
});

describe('the dev box', () => {
  // A clip entry it can't read is the exception: the box takes the bytes and faults on reaching them.
  it.each(FIXTURE.refused.filter((r) => !r.name.startsWith('clip_append')))('is unchanged by $name', (r) => {
    const s = everything();
    s.apply(FrameType.Move, padMovePayload({ motion: MOTION_LEFT_STICK, values: [1234, 0] })!);
    s.apply(FrameType.Output, motor(PadOut.MotorHigh, 1234));
    const before = snapshot(s);
    s.apply(r.opcode, bytes(r.payload));
    expect(snapshot(s)).toEqual(before);
  });

  it('keeps a stick moved until a 0, and an output set until it is released, on a pad that has them', () => {
    const s = new BoxState(caps(0x003, 0xffffn));
    const active = () => s.health().injectionActive;
    s.apply(FrameType.Move, padMovePayload({ motion: MOTION_LEFT_STICK, values: [-70000, 5] })!);
    expect([...s.moved]).toEqual([[MOTION_LEFT_STICK, [-65535, 5]]]);
    expect(active()).toBe(true);
    s.apply(FrameType.Move, padMovePayload({ motion: MOTION_LEFT_STICK, values: [0, 0] })!);
    expect(active()).toBe(false);
    s.apply(FrameType.Output, motor(PadOut.MotorLow, 0));
    s.apply(FrameType.Output, motor(PadOut.MotorLeftTrigger, 5));
    expect([...s.outputs]).toEqual([[`${PAD_OUT}:${PadOut.MotorLow}`, [0, 0]]]);
    expect(active()).toBe(true);
    s.apply(FrameType.Output, outputPayload({ cls: PAD_OUT, id: PadOut.MotorLow, value: null })!);
    expect(active()).toBe(false);
  });

  it('writes a whole-class lock to each control the device has, less the switches a scale is not for', () => {
    const s = new BoxState(caps(0x7f3, 0xffffn));
    const all = (cls: LockClass, scale: number) => {
      s.apply(FrameType.Lock, lockPayload(cls, LOCK_ID_ALL, Direction.Both, scale));
      return s.locks().entries.filter((e) => e.cls === cls).map((e) => [e.id, e.direction, e.scale]);
    };
    const each = (ids: number[], scale: number) => ids.map((id) => [id, Direction.Both, scale]);
    expect(all(LockClass.PadOut, 25)).toEqual(each([0, 1, 4, 5, 6, 7, 8, 9, 10], 25));
    expect(all(LockClass.PadTouch, -100)).toEqual(each([2, 3, 4, 5], -100));
    // One side changed takes the control's two sides apart.
    s.apply(FrameType.Lock, lockPayload(LockClass.PadOut, 0, Direction.Negative, 60));
    expect(s.locks().entries.filter((e) => e.cls === LockClass.PadOut && e.id === 0).map((e) => [e.direction, e.scale])).toEqual([
      [Direction.Positive, 25],
      [Direction.Negative, 60],
    ]);
  });

  it('lets go of what a disconnected pad held and keeps the locks', () => {
    const s = everything();
    s.apply(FrameType.Move, padMovePayload({ motion: MOTION_FIRST_FINGER, values: [77, 5] })!);
    s.apply(FrameType.Output, motor(PadOut.MotorLow, 9));
    s.apply(FrameType.Inject, injectPayload(PAD_BTN, 0, Action.Press));
    s.apply(FrameType.Lock, lockPayload(LockClass.PadButton, 1, Direction.Positive, 0));
    s.disconnectPad();
    expect([s.moved.size, s.outputs.size, s.usages(), s.session, s.health().padAttached]).toEqual([0, 0, [], 1, false]);
    expect(s.locks().entries).toHaveLength(1);
    s.apply(FrameType.Inject, injectPayload(PAD_BTN, 0, Action.Press));
    expect(s.usages()).toEqual([]);
  });

  it('clears everything after 1 s with no frame, and on RESET', () => {
    let now = 0;
    const s = new BoxState(caps(0xfff, 1n), () => now);
    const press = () => s.apply(FrameType.Inject, injectPayload(PAD_BTN, 0, Action.Press));
    press();
    now = SILENCE_MS;
    s.hear();
    expect(s.usages()).toEqual([{ cls: PAD_BTN, id: 0 }]);
    now += SILENCE_MS + 1;
    s.hear();
    expect([s.usages(), s.session]).toEqual([[], 1]);
    press();
    s.apply(FrameType.Reset, new Uint8Array([0]));
    expect([s.usages(), s.session]).toEqual([[], 2]);
    expect(s.watches(CatchClass.PadButton, 0)).toBe(false);
  });

  it('lets go of clip settings alone after 1 s with no frame, and a streaming clip on STOP', () => {
    let now = 0;
    const s = new BoxState(caps(0xfff, 1n), () => now);
    s.apply(FrameType.ClipSet, new Uint8Array([CLIP_SET_LOOP, 1, 0]));
    now = SILENCE_MS + 1;
    s.hear();
    expect([s.clip().loop, s.session]).toEqual([false, 1]);
    s.apply(FrameType.ClipAppend, new Uint8Array([0, 5, 0]));
    expect(s.clip().totalBytes).toBe(3);
    s.apply(FrameType.ClipCtrl, new Uint8Array([ClipOp.Stop]));
    expect(s.clip().totalBytes).toBe(0);
  });
});
