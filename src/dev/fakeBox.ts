// A box for the dev server: open any dashboard page with `?fakebox` and Connect finds a box that answers
// every query with a G502 X LIGHTSPEED's figures and takes every command as a real one does (boxState.ts).
// Only the dev build loads it, so the dashboard's connected pages can be looked at and checked without
// hardware.
//
// `?fakebox=a,b` adds scenarios, so each rare state can be brought up and looked at:
//   no-port, needs-click, denied   Connect fails before a port is picked
//   busy, tab, stuck, silent, unreadable, old
//                                  the port answers that way
//   noids                          the port reports no USB IDs
//   unsupported, insecure          the page can't reach a port at all
//   granted                        the port was picked on an earlier visit: a box remembered from it connects
//                                  when the dashboard opens, without Connect
//   newer, older                   the box speaks a newer or an older protocol (older: v3.5.1, one below the dashboard's)
//   oldest                         v3.2.0 on protocol 5, with no Render, Spread or Exact polling to answer
//   refused, logitech125, razer125, lateclicks, puck
//                                  a device the box refused, a Logitech mouse declaring 125 Hz, a Razer mouse
//                                  measured at 125 Hz, a mouse that sends clicks late, a Steam Controller puck:
//                                  each draws its offer on Overview, and all but razer125 take the fix
//   refusedaudio                   a controller the box refused for its audio alone
//   nomouse, keyboard              nothing cloned, or a keyboard
//   dualsense, xboxone, genericpad, steam
//                                  a controller: every control but paddles; one that reports on change; 12
//                                  numbered buttons and two sticks; trackpads, and a mouse and keyboard too
//   pedals, handbrake              a controller of three axes and no buttons, or of one axis and one button
//   padoff, detach                 with a controller: its dongle with none connected, or one that disconnects 3 s
//                                  after something is held on it
//   imperfect                      imperfect clones allowed (the Advanced tab's controls)
//   fail                           every command the box is sent is refused
//   transfers                      each TRANSFER ends the next way in turn, then with an unknown status
//   lost                           the box stops answering 4 s after it connects
//   logs                           a long device log with warnings, errors and a very long line
//   events                         the box streams catch events once subscribed; with a controller, one in use
//   gone, reverted                 an update whose box never comes back, or comes back on the old version
//   clip                           a clip retained and playing
//   full                           every table holding entries and every option away from its default

import type { BoxesDeps, LocksLike, SerialLike } from '../app/pages/dashboard/boxes';
import { boxId } from '../app/pages/dashboard/session';
import { CTRL_BAUD, CH343_PID, SerialLink, WCH_VID, usbIds, type SerialLinkEvents } from '../dashboard/serial';
import { BoxState } from './boxState';
import { atRest, lightScript, padScript, startingState } from './padScript';
import {
  BearingMode,
  CATCH_ID_ANY,
  CatchClass,
  ClipOp,
  ClipState,
  ClockDomain,
  DeviceKind,
  Direction,
  EmitMode,
  EXACT_POLL_PROTO,
  FrameDecoder,
  FrameType,
  ImageState,
  LockClass,
  LogLevel,
  NO_PAD,
  PAD_AXIS,
  PAD_BTN,
  PAD_FULL,
  PAD_OUT,
  PAD_STICK_MAX,
  PadAxis,
  PadButton,
  PadKind,
  PadOut,
  PatchSection,
  type PatchSet,
  PROTO_VER,
  RenderMode,
  RewriteAction,
  TransferStage,
  TransferStatus,
  TransformOp,
  TF_UNIT,
  type Caps,
  type CatchEvent,
  type CatchState,
  type DeviceInfo,
  type PadCaps,
  type Rate,
  type Version,
} from '../dashboard/protocol';

const on = new Set(
  (new URLSearchParams(location.search).get('fakebox') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);

const VERSION: Version = {
  protoVer: on.has('newer') ? PROTO_VER + 1 : on.has('older') ? PROTO_VER - 1 : on.has('oldest') ? 5 : PROTO_VER,
  fwMajor: 3,
  fwMinor: on.has('oldest') ? 2 : on.has('older') ? 5 : 6,
  fwPatch: on.has('older') ? 1 : 0,
  mac: [0x58, 0x8c, 0x81, 0xdf, 0x1e, 0x28],
  name: 'Desk',
};

const MOUSE = { nButtons: 5, hasX: true, hasY: true, hasWheel: true, hasPan: false, hasReportId: false, nHid: 3 };
const NO_MOUSE = { nButtons: 0, hasX: false, hasY: false, hasWheel: false, hasPan: false, hasReportId: false, nHid: 0 };
const KEYBOARD = { nKeys: 104, nkro: true, hasConsumer: true, hasSystem: false, hasReportId: true };
const NO_KEYBOARD = { nKeys: 0, nkro: false, hasConsumer: false, hasSystem: false, hasReportId: false };

interface FakePad {
  vid: number;
  pid: number;
  product: string;
  nHid: number;
  rate: Rate;
  pad: PadCaps;
}
const continuous = (us: number): Rate => ({ nativePeriodUs: us, pollPeriodUs: us, confident: true, changeDriven: false });
const PADS: Record<string, FakePad> = {
  dualsense: {
    vid: 0x054c, pid: 0x0ce6, product: 'DualSense Wireless Controller', nHid: 1, rate: continuous(4000),
    pad: { kind: PadKind.DualSense, buttons: 0x10ffffn, axes: 0x3f, motion: 0x3f, touch: 0x3, out: 0x7f3 },
  },
  xboxone: {
    vid: 0x045e, pid: 0x02ea, product: 'Controller', nHid: 0,
    rate: { nativePeriodUs: 0, pollPeriodUs: 4000, confident: false, changeDriven: true },
    pad: { kind: PadKind.Gip, buttons: 0x7fffn, axes: 0x3f, motion: 0, touch: 0, out: 0x80f },
  },
  genericpad: {
    vid: 0x0079, pid: 0x0006, product: 'Generic USB Joystick', nHid: 1, rate: continuous(8000),
    pad: { kind: PadKind.Generic, buttons: 0xfff_0000_7800n, axes: 0x0f, motion: 0, touch: 0, out: 0 },
  },
  pedals: {
    vid: 0x044f, pid: 0xb660, product: 'Pedals', nHid: 1, rate: continuous(8000),
    pad: { kind: PadKind.Generic, buttons: 0n, axes: 0x07, motion: 0, touch: 0, out: 0 },
  },
  handbrake: {
    vid: 0x044f, pid: 0xb661, product: 'Handbrake', nHid: 1, rate: continuous(8000),
    pad: { kind: PadKind.Generic, buttons: 1n << 32n, axes: 0x01, motion: 0, touch: 0, out: 0 },
  },
  steam: {
    vid: 0x28de, pid: 0x1142, product: 'Steam Controller', nHid: 3, rate: continuous(4000),
    pad: { kind: PadKind.Steam, buttons: 0x037fffn, axes: 0x33, motion: 0x3f, touch: 0x3, out: 0x30 },
  },
  puck: {
    vid: 0x28de, pid: 0x1304, product: 'Steam Controller Puck', nHid: 5, rate: continuous(4000),
    pad: { kind: PadKind.Steam, buttons: 0xffffffn, axes: 0x3f, motion: 0x3f, touch: 0x3, out: 0x3 },
  },
};
const fakePad = Object.entries(PADS).find(([name]) => on.has(name))?.[1];

const DEVICE: DeviceInfo = fakePad
  ? { vid: fakePad.vid, pid: fakePad.pid, bcdDevice: 0x0100, bcdUsb: 0x0200, hasSerial: false, hasBos: false, kind: DeviceKind.Pad, product: fakePad.product }
  : on.has('refused') || on.has('refusedaudio')
  ? { vid: 0, pid: 0, bcdDevice: 0, bcdUsb: 0, hasSerial: false, hasBos: false, kind: DeviceKind.Unknown, product: '' }
  : on.has('lateclicks')
  ? { vid: 0x1532, pid: 0x00e6, bcdDevice: 0x0100, bcdUsb: 0x0200, hasSerial: true, hasBos: false, kind: DeviceKind.Mouse, product: 'Razer mouse' }
  : on.has('razer125')
  ? { vid: 0x1532, pid: 0x00c1, bcdDevice: 0x0100, bcdUsb: 0x0200, hasSerial: true, hasBos: false, kind: DeviceKind.Mouse, product: 'Razer Viper V3 Pro' }
  : on.has('keyboard')
  ? { vid: 0x31e3, pid: 0x1322, bcdDevice: 0x0100, bcdUsb: 0x0200, hasSerial: true, hasBos: false, kind: DeviceKind.Keyboard, product: 'Wooting 60HE+' }
  : { vid: 0x046d, pid: 0xc098, bcdDevice: 0x0100, bcdUsb: 0x0200, hasSerial: true, hasBos: false, kind: DeviceKind.Mouse, product: 'G502 X LIGHTSPEED' };

const DEVICE_DESCRIPTOR = new Uint8Array([
  0x12, 0x01, DEVICE.bcdUsb & 0xff, DEVICE.bcdUsb >> 8, 0x00, 0x00, 0x00, 0x40,
  DEVICE.vid & 0xff, DEVICE.vid >> 8, DEVICE.pid & 0xff, DEVICE.pid >> 8,
  DEVICE.bcdDevice & 0xff, DEVICE.bcdDevice >> 8, 0x01, 0x02, DEVICE.hasSerial ? 0x03 : 0x00, 0x01,
]);

// One HID interface, sending on endpoint 7.
const PUCK_CONFIGURATION = new Uint8Array([
  9, 0x02, 25, 0, 1, 1, 0, 0x80, 50, 9, 0x04, 6, 0, 1, 0x03, 0, 0, 0, 7, 0x05, 0x87, 0x03, 64, 0, 32,
]);

const TRANSFER_TURNS: [number, TransferStage, number][] = [
  [TransferStatus.Ok, TransferStage.Status, 18],
  [TransferStatus.Busy, TransferStage.Setup, 0],
  [TransferStatus.Busy, TransferStage.Data, 8],
  [TransferStatus.Suspended, TransferStage.Setup, 0],
  [TransferStatus.Error, TransferStage.Data, 8],
  [TransferStatus.Refused, TransferStage.Setup, 0],
  [TransferStatus.Stall, TransferStage.Data, 8],
  [TransferStatus.NoAnswer, TransferStage.Data, 8],
  [TransferStatus.NoAnswer, TransferStage.Status, 18],
  [TransferStatus.NoDevice, TransferStage.Setup, 0],
  [0x42, TransferStage.Status, 0],
];
let transferTurn = 0;

const chip = { major: 3, minor: 6, patch: 0, slot: 0, state: ImageState.Valid };
const old = { ...chip, minor: 5, patch: 1 };

const mouse = !on.has('nomouse') && !on.has('refusedaudio') && !on.has('keyboard') && (!fakePad || on.has('steam'));
const keyboard = on.has('keyboard') || on.has('steam');
const CAPS: Caps = {
  mouse: mouse ? MOUSE : { ...NO_MOUSE, nHid: fakePad?.nHid ?? 0 },
  keyboard: keyboard ? KEYBOARD : NO_KEYBOARD,
  mouseChangeDriven: false,
  kbdChangeDriven: keyboard,
  pad: fakePad?.pad ?? NO_PAD,
  keyLights: on.has('keyboard') ? 0b1110n : 0n,
};
const CLOCK: CatchState['clock'] = { offsetUs: 412, ratePpb: 0, delayUs: 6, ageMs: 212 };

const ANSWERS: Record<string, unknown> = {
  handshake: VERSION,
  queryVersion: VERSION,
  queryHealth: {
    linkUp: true, mouseAttached: mouse, cloneConfigured: !on.has('nomouse') && !on.has('refusedaudio'), injectionActive: false, rateConfident: fakePad?.rate.confident ?? mouse,
    lockOn: false, catchOn: false, kbdAttached: keyboard, rewriteOn: false, patchOn: false, transformOn: false, padAttached: false,
  },
  queryDeviceInfo: on.has('nomouse') ? null : DEVICE,
  queryCaps: CAPS,
  queryRate: fakePad?.rate ?? { nativePeriodUs: on.has('razer125') ? 8000 : 1000, pollPeriodUs: 1000, confident: mouse, changeDriven: on.has('keyboard') },
  queryStats: {
    injectEmits: 0, txDrops: 0, txMerges: 0, txMaxdepth: 0, txWedges: 0, wakeups: 0, resetCount: 0,
    configCount: 1, linkRxDrops: 0, hostRxDrops: 0, relayDrops: 0, session: 1, hostRestarts: 0,
    audioInDrops: 0, audioOutDrops: on.has('dualsense') ? 12 : 0,
  },
  queryImperfect: {
    allowed: on.has('imperfect') || on.has('puck'), overCapacity: on.has('nomouse') || on.has('refused') || on.has('puck'),
    cloneImperfect: on.has('refused') || on.has('refusedaudio') || on.has('puck'),
  },
  queryMovementRiding: 0,
  queryBearing: { windowMs: 20, mode: BearingMode.PerAxis },
  queryEmitPace: { mode: EmitMode.Learned, fixedHz: 1000, resolvedHz: 1000, forceHz: 0, advertisedHz: on.has('logitech125') ? 125 : 1000, forceActive: false },
  queryRender: { mode: RenderMode.Despiked, full: false, ready: true },
  querySpread: { percent: 100, spanUs: 1000 },
  queryExactPolling: true,
  queryRewrite: { tableFull: false, gen: 0, entries: [] },
  queryPatches: { applied: false, pending: false, refused: false, tableFull: false, entries: [] },
  queryFirmware: { device: chip, host: chip, slotSize: 0x1f0000, deviceStaged: false, hostStaged: false },
};

const FULL = {
  locks: [
    { cls: LockClass.Axis, id: 0, direction: Direction.Both, scale: 40 },
    { cls: LockClass.Axis, id: 1, direction: Direction.Negative, scale: -100 },
    { cls: LockClass.Button, id: 1, direction: Direction.Both, scale: 0 },
    { cls: LockClass.Key, id: 0x04, direction: Direction.Positive, scale: 0 },
  ],
  transforms: [
    { op: TransformOp.Swap, sclass: LockClass.Axis, sid: 0, dclass: LockClass.Axis, did: 1, level: 0, amount: TF_UNIT },
    { op: TransformOp.Remap, sclass: LockClass.Button, sid: 3, dclass: LockClass.Button, did: 4, level: 0, amount: 0 },
    { op: TransformOp.Remap, sclass: LockClass.Button, sid: 4, dclass: LockClass.Axis, did: 2, level: 0, amount: 20 },
    { op: TransformOp.Copy, sclass: LockClass.Axis, sid: 2, dclass: LockClass.Button, did: 2, level: 3, amount: 0 },
  ],
  triggers: [
    { cls: LockClass.Button, id: 4, edge: Direction.Positive, action: ClipOp.Toggle as const, consume: true, oncePerRun: false, level: 0 },
    { cls: LockClass.Axis, id: 0, edge: Direction.Positive, action: ClipOp.Start as const, consume: false, oncePerRun: true, level: -40 },
    { cls: CatchClass.Bus, id: 1, edge: Direction.Positive, action: ClipOp.Stop as const, consume: false, oncePerRun: false, level: 0 },
  ],
  catches: [{ cls: CatchClass.HidIn, id: 0, dir: Direction.Positive, capture: 16, dropped: 4 }],
};
// The same tables on a controller, which has none of the mouse's controls.
const FULL_PAD = {
  locks: [
    { cls: LockClass.PadAxis, id: PadAxis.LeftX, direction: Direction.Both, scale: 40 },
    { cls: LockClass.PadAxis, id: PadAxis.LeftY, direction: Direction.Negative, scale: -100 },
    { cls: LockClass.PadButton, id: PadButton.South, direction: Direction.Positive, scale: 0 },
    { cls: LockClass.PadOut, id: PadOut.MotorLow, direction: Direction.Both, scale: 50 },
  ],
  transforms: [
    { op: TransformOp.Remap, sclass: PAD_AXIS, sid: PadAxis.LeftX, dclass: PAD_BTN, did: PadButton.DpadLeft, level: -16000, amount: 0 },
    { op: TransformOp.Copy, sclass: PAD_AXIS, sid: PadAxis.RightTrigger, dclass: PAD_OUT, did: PadOut.MotorLow, level: 0, amount: TF_UNIT / 2 },
    { op: TransformOp.Remap, sclass: PAD_BTN, sid: PadButton.South, dclass: PAD_AXIS, did: PadAxis.LeftY, level: 0, amount: PAD_STICK_MAX },
    { op: TransformOp.Swap, sclass: PAD_AXIS, sid: PadAxis.LeftTrigger, dclass: PAD_BTN, did: PadButton.LeftShoulder, level: 32768, amount: PAD_FULL },
  ],
  triggers: [
    { cls: PAD_AXIS, id: PadAxis.RightTrigger, edge: Direction.Positive, action: ClipOp.Start as const, consume: true, oncePerRun: false, level: 32768 },
    { cls: PAD_OUT, id: PadOut.MotorLow, edge: Direction.Both, action: ClipOp.Restart as const, consume: false, oncePerRun: false, level: 13107 },
    { cls: CatchClass.Bus, id: 1, edge: Direction.Positive, action: ClipOp.Stop as const, consume: false, oncePerRun: false, level: 0 },
  ],
};
const PLAYING = {
  state: ClipState.Playing, freeBytes: 40000, totalBytes: 25536, played: 812, ticks: 2400, underruns: 0, overruns: 0,
  seqGaps: 0, xfers: 0, xferErrs: 0, gated: 0, held: [], autolock: 0, loop: true, retain: true,
  finalized: true, ride: false, packetTriggers: [],
};
export const state = new BoxState(
  CAPS,
  Date.now,
  { ...(on.has('full') && FULL), ...(on.has('full') && CAPS.pad.kind !== PadKind.None && FULL_PAD), ...(on.has('clip') && { clip: PLAYING }) },
  () => (ANSWERS.queryImperfect as { allowed: boolean }).allowed,
);
if (on.has('padoff')) state.attached = false;

const STATE_ANSWERS: Record<string, () => unknown> = {
  queryHealth: () => {
    const h = ANSWERS.queryHealth as { injectionActive: boolean };
    const s = state.health();
    return { ...h, ...s, injectionActive: h.injectionActive || s.injectionActive };
  },
  queryLocks: () => state.locks(),
  queryCatch: () => state.catchState(CLOCK, on.has('full') ? 4 : 0),
  queryTransforms: () => state.transforms(),
  queryClip: () => state.clip(),
  queryClipTriggers: () => state.clipTriggers(),
  queryStats: () => ({ ...(ANSWERS.queryStats as object), session: 1 + state.session }),
};

// Every table holding something, and every option off its default.
if (on.has('full')) {
  Object.assign(ANSWERS, {
    queryHealth: { ...(ANSWERS.queryHealth as object), injectionActive: true, rewriteOn: true, patchOn: true },
    queryRewrite: {
      tableFull: false,
      gen: 3,
      entries: [
        { cls: CatchClass.HidIn, id: 0, dir: Direction.Positive, action: RewriteAction.Drop, mlen: 2, off: 0, plen: 0, hits: 12840 },
        { cls: CatchClass.Control, id: 0, dir: Direction.Both, action: RewriteAction.Answer, mlen: 8, off: 0, plen: 18, hits: 3 },
      ],
    },
    queryPatches: {
      applied: true,
      pending: true,
      refused: false,
      tableFull: false,
      entries: [
        { section: PatchSection.Device, cfg: 0, index: 0, offset: 8, len: 4 },
        { section: PatchSection.String, cfg: 0, index: 2, offset: 0, len: 22 },
      ],
    },
    queryImperfect: { allowed: true, overCapacity: true, cloneImperfect: true },
    queryMovementRiding: 8,
    queryBearing: { windowMs: 35, mode: BearingMode.Vector },
    queryEmitPace: { mode: EmitMode.Fixed, fixedHz: 500, resolvedHz: 500, forceHz: 1000, advertisedHz: 1000, forceActive: true },
    queryRender: { mode: RenderMode.Off, full: true, ready: false },
    querySpread: { percent: 50, spanUs: 0 },
    queryExactPolling: false,
  });
}

const hex4 = (n: number) => n.toString(16).toUpperCase().padStart(4, '0');
const LOG = [
  'inter-chip link up',
  'configuration -> index 0',
  '  intf 0 in ep 0x81 rpt 13',
  `clone active: VID=${hex4(DEVICE.vid)} PID=${hex4(DEVICE.pid)} cfg=1 ifs=3 fw=3.6.0`,
];
const LONG_LOG: [LogLevel, string][] = [
  ...Array.from({ length: 60 }, (_, i) => [LogLevel.Info, `poll ${i}: 1000 Hz, 0 dropped`] as [LogLevel, string]),
  [LogLevel.Warn, 'relay: endpoint 0x83 stalled, clearing'],
  [LogLevel.Error, 'host link: frame CRC mismatch (seq 4211), resynchronising'],
  [LogLevel.Info, `descriptor ${'0123456789abcdef'.repeat(12)}`],
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const refused = () => Promise.reject(new Error('The box refused that.'));

// One link per open. After an update, the box answers as the scenario says: not at all, or on the old
// version.
let updated = false;
let streaming = false;
let eventSeq = 0;
let connectedAt = 0;
let leaving = false;

// The state a new subscription starts with. `frame` is a CATCH payload.
function begin(frame: Uint8Array, events: SerialLinkEvents) {
  const [cls, id, on] = [frame[0], frame[1] | (frame[2] << 8), frame[4]];
  if (!on || (fakePad && !state.attached)) return;
  const covers = (c: number, i: number) => (cls === CatchClass.Any || cls === c) && (id === CATCH_ID_ANY || id === i);
  for (const ev of startingState(CAPS, covers)) events.onEvent?.(ev, eventSeq++ & 0xff);
}

// What the real device sends while a page watches it. A mouse's packets stop after 300.
function stream(events: SerialLinkEvents) {
  if (streaming || !state.health().catchOn) return;
  streaming = true;
  const watches = (cls: number, id: number, sides?: number[]) => state.attached === !!fakePad && state.watches(cls, id, sides);
  const script = fakePad ? padScript(fakePad.pad, watches) : on.has('keyboard') ? lightScript(watches) : null;
  let step = 0;
  const tick = setInterval(() => {
    if (!state.health().catchOn || (!script && step > 300)) {
      clearInterval(tick);
      streaming = false;
      return;
    }
    const sent = script ? script(step) : [packet(step)];
    for (const ev of sent) events.onEvent?.(ev, eventSeq++ & 0xff);
    step++;
  }, 100);
}

const packet = (step: number): CatchEvent => ({
  kind: 'traffic',
  traffic: {
    tsUs: (Date.now() * 1000) >>> 0,
    clk: ClockDomain.Device,
    cls: CatchClass.HidIn,
    id: 1,
    dir: Direction.Positive,
    flags: 0,
    trueLen: 8,
    bytes: new Uint8Array([0, step & 0xff, 0, 0, 0, 0, 0, 0]),
  },
});

function devLink(port: SerialPort, events: SerialLinkEvents): SerialLink {
  const silent = () => (on.has('lost') && connectedAt > 0 && Date.now() - connectedAt > 4000) || (updated && on.has('gone'));
  const base: Record<string | symbol, unknown> = {
    serialPort: port,
    lastRxAt: Date.now(),
    open: async () => {
      if (silent()) throw new Error('The port went away');
      connectedAt ||= Date.now();
      setTimeout(() => {
        LOG.forEach((text) => events.onLog?.({ level: LogLevel.Info, text }));
        if (on.has('logs')) LONG_LOG.forEach(([level, text]) => events.onLog?.({ level, text }));
      }, 400);
    },
    close: async () => {},
    stageFirmware: async (_t: number, image: Uint8Array, progress?: (w: number, t: number) => void) => {
      const total = image.length || 1_000_000;
      for (let w = 0; w <= total; w += Math.ceil(total / 40)) {
        progress?.(Math.min(w, total), total);
        await sleep(60);
      }
      progress?.(total, total);
    },
    activateFirmware: async () => {
      updated = true;
      await sleep(400);
    },
    queryFirmware: async () => {
      if (silent()) throw new Error('No reply');
      // A chip that took the update boots its other slot; a reverted one stays where it was.
      if (!updated) return structuredClone(ANSWERS.queryFirmware);
      const moved = { ...chip, slot: 1 };
      return { ...(ANSWERS.queryFirmware as object), device: moved, host: on.has('reverted') ? old : moved };
    },
    transfer: async (ep: number, type: number, req: number, value: number, _index: number, length: number) => {
      if (silent()) throw new Error('No reply');
      const reply = (status: TransferStatus, stage: TransferStage, data = new Uint8Array(0)) => ({ ep, status, stage, data });
      if (on.has('fail') || !(ANSWERS.queryImperfect as { allowed: boolean }).allowed) {
        return reply(TransferStatus.Refused, TransferStage.Setup);
      }
      if (on.has('nomouse')) return reply(TransferStatus.NoDevice, TransferStage.Setup);
      await sleep(40);
      if (on.has('transfers')) {
        const [status, stage, n] = TRANSFER_TURNS[transferTurn++ % TRANSFER_TURNS.length];
        return reply(status, stage, DEVICE_DESCRIPTOR.slice(0, Math.min(n, length)));
      }
      if (type === 0x80 && req === 6 && value === 0x0100) {
        return reply(TransferStatus.Ok, TransferStage.Status, DEVICE_DESCRIPTOR.slice(0, length));
      }
      if (on.has('puck') && type === 0x80 && req === 6 && value === 0x0200) {
        return reply(TransferStatus.Ok, TransferStage.Status, PUCK_CONFIGURATION.slice(0, length));
      }
      return reply(TransferStatus.Stall, type & 0x80 && length ? TransferStage.Data : TransferStage.Status);
    },
  };
  // The dashboard's encoders build each frame and the box's state reads its bytes, so a frame a box refuses
  // changes nothing here either.
  const wire = Object.assign(new SerialLink(port), {
    send: async (frame: Uint8Array) => {
      if (on.has('fail')) return refused();
      new FrameDecoder().feed(frame, (f) => {
        state.apply(f.ty, f.payload);
        if (on.has('events') && f.ty === FrameType.Catch) begin(f.payload, events);
      });
      if (on.has('events')) stream(events);
      if (on.has('detach') && !leaving && state.health().injectionActive) {
        leaving = true;
        setTimeout(() => {
          const left = on.has('events') && fakePad ? atRest(fakePad.pad, (cls, id, sides) => state.watches(cls, id, sides)) : [];
          state.disconnectPad();
          for (const ev of left) events.onEvent?.(ev, eventSeq++ & 0xff);
        }, 3000);
      }
    },
  }) as unknown as Record<string, unknown>;
  return new Proxy(base, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === 'then') return undefined;
      if (typeof key !== 'string') return undefined;
      if (!silent()) target.lastRxAt = Date.now();
      // Protocol 5 has no Render or Spread, and nothing before protocol 11 has Exact polling: such a query goes unanswered.
      if (on.has('oldest') && (key === 'queryRender' || key === 'querySpread')) return () => new Promise(() => {});
      if (VERSION.protoVer < EXACT_POLL_PROTO && key === 'queryExactPolling') return () => new Promise(() => {});
      if (key in STATE_ANSWERS) {
        return async () => {
          if (silent()) throw new Error('No reply');
          state.hear();
          return STATE_ANSWERS[key]();
        };
      }
      if (key in ANSWERS) return async () => (silent() ? Promise.reject(new Error('No reply')) : structuredClone(ANSWERS[key]));
      if (key.startsWith('query')) return async () => (silent() ? Promise.reject(new Error('No reply')) : undefined);
      // Imperfect clone and the emit option take, as a box's do, so a fix offered on Overview can finish.
      if (key === 'allowImperfectClones' || key === 'setEmitPace') {
        return async (...args: number[]) => {
          if (on.has('fail')) return refused();
          const imp = ANSWERS.queryImperfect as { allowed: boolean };
          const e = ANSWERS.queryEmitPace as { mode: number; fixedHz: number; forceHz: number; advertisedHz: number; forceActive: boolean };
          if (key === 'allowImperfectClones') imp.allowed = !!args[0];
          else [e.mode, e.fixedHz, e.forceHz] = [args[0], args[1] ?? 0, args[2] ?? 0];
          e.forceActive = e.forceHz > 0 && imp.allowed;
          if (e.forceActive) e.advertisedHz = e.forceHz;
        };
      }
      if (key === 'setExactPolling') {
        return async (value: boolean) => {
          if (on.has('fail')) return refused();
          ANSWERS.queryExactPolling = value;
        };
      }
      if (key === 'setPatch') {
        return async (section: PatchSection, cfg: number, index: number, offset: number, bytes: Uint8Array) => {
          if (on.has('fail')) return refused();
          const p = ANSWERS.queryPatches as PatchSet;
          p.entries = p.entries.filter((e) => e.section !== section || e.cfg !== cfg || e.index !== index || e.offset !== offset);
          if (bytes.length) p.entries.push({ section, cfg, index, offset, len: bytes.length });
          p.pending = true;
        };
      }
      if (key === 'applyPatch') {
        return async () => {
          if (on.has('fail')) return refused();
          const p = ANSWERS.queryPatches as PatchSet;
          p.applied = p.entries.length > 0;
          p.pending = false;
        };
      }
      const command = wire[key];
      return typeof command === 'function' ? command.bind(wire) : undefined;
    },
  }) as unknown as SerialLink;
}

class DevPort {
  getInfo() {
    return on.has('noids') ? {} : { usbVendorId: WCH_VID, usbProductId: CH343_PID };
  }
  async open() {}
  async close() {}
  async forget() {}
  readable = null;
  writable = null;
}

const chooseError = (): Error | null => {
  const named = (name: string, message: string) => Object.assign(new Error(message), { name });
  if (on.has('no-port')) return named('NotFoundError', 'No port selected by the user.');
  if (on.has('needs-click')) return named('SecurityError', 'Must be handling a user gesture to show a permission request.');
  if (on.has('denied')) return new Error('The device was disconnected by the operating system.');
  return null;
};

export function fakeBoxDeps(): Partial<BoxesDeps> {
  const port = new DevPort() as unknown as SerialPort;
  let chosen = on.has('granted');
  const otherTab: LocksLike = {
    request: () => Promise.reject(new DOMException('The request was aborted.', 'AbortError')),
    query: async () => ({ held: [{ name: `medius-box:${boxId(VERSION)}` }] }),
  };
  const serial: SerialLike = {
    getPorts: async () => (chosen ? [port] : []),
    addEventListener() {},
    removeEventListener() {},
  };
  return {
    serial: on.has('unsupported') ? null : serial,
    supported: !on.has('unsupported'),
    secure: !on.has('insecure'),
    choose: async () => {
      const e = chooseError();
      if (e) throw e;
      chosen = true;
      return port;
    },
    // A real port takes about this long to open and answer the probe's queries.
    probe: async () => {
      await sleep(250);
      const ids = usbIds(port);
      if (on.has('busy') || on.has('tab')) return { kind: 'busy', ids };
      if (on.has('stuck')) return { kind: 'stuck', ids };
      if (on.has('silent') || (on.has('lost') && connectedAt > 0)) return { kind: 'silent', ids };
      if (on.has('unreadable')) return { kind: 'unreadable', ids };
      if (on.has('old')) return { kind: 'old-firmware', version: { ...VERSION, protoVer: 3, fwMajor: 3, fwMinor: 1, fwPatch: 0 } };
      return { kind: 'box', version: VERSION, device: on.has('nomouse') ? null : DEVICE, baud: CTRL_BAUD };
    },
    makeLink: devLink,
    ...(on.has('tab') && { locks: otherTab }),
  };
}
