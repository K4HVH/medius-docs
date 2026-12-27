/// <reference types="w3c-web-serial" />
// Control link over Web Serial: framing, QUERY/RESP correlation by SEQ and selector, and the version
// handshake, as in the medius crate.

import {
  anyPending,
  assembleTransfer,
  BearingMode,
  bearingPayload,
  catchPayload,
  clearClipTriggersPayload,
  clearNamePayload,
  clearRewritePayload,
  clearTransformPayload,
  clipAppendPayload,
  clipCtrlPayload,
  ClipOp,
  clipPacketTriggerPayload,
  clipSetPayload,
  clipTriggerPayload,
  Direction,
  EmitMode,
  emitPayload,
  encode,
  encodeClipEntry,
  filterEverything,
  FrameDecoder,
  FrameType,
  imperfectPayload,
  INJ_BTN,
  INJ_KEY,
  INJ_MEDIA,
  injectPayload,
  LedMode,
  ledPayload,
  LedTarget,
  LOCK_SCALE_BLOCK,
  LOCK_SCALE_PASS,
  LockClass,
  lockPayload,
  isRelativeDirection,
  isWeighed,
  MAX_PAYLOAD,
  MIN_PROTO_VER,
  moveCursorPayload,
  movePanPayload,
  outputPayload,
  padMovePayload,
  moveRidePayload,
  moveWheelPayload,
  MV_F_DISCARD,
  MV_F_FLUSH,
  MV_F_NOW,
  namePayload,
  OPT_BEARING,
  OPT_EMIT,
  OPT_IMPERFECT,
  OPT_MOVE_RIDE,
  OPT_RENDER,
  OPT_SPREAD,
  OPT_EXACT_POLL,
  OTA_CHUNK,
  OTA_CREDIT,
  OTA_OP_ABORT,
  OTA_OP_ACTIVATE,
  OTA_OP_BEGIN,
  OTA_OP_DATA,
  OTA_OP_END,
  OTA_TGT_DEVICE,
  parseLog,
  parseMotionEvent,
  parsePadEvent,
  parseResp,
  parseTrafficEvent,
  parseTransferChunk,
  parseUsageEvent,
  patchApplyPayload,
  patchClearPayload,
  patchPayload,
  PatchSection,
  PROTO_VER,
  Q_CAPS,
  Q_CATCH,
  Q_CLIP,
  Q_CLIP_TRIGGERS,
  Q_DEVICE_INFO,
  Q_FIRMWARE,
  Q_HEALTH,
  Q_LOCKS,
  Q_OPTIONS,
  Q_PATCH_ENTRY,
  Q_PATCHES,
  Q_RATE,
  Q_REWRITE,
  Q_REWRITE_ENTRY,
  Q_STATS,
  Q_TRANSFORMS,
  Q_VERSION,
  queryEntryPayload,
  queryPayload,
  rawPayload,
  rebootPayload,
  RebootTarget,
  RenderMode,
  renderPayload,
  rewritePayload,
  RST_F_NVS,
  spreadPayload,
  exactPollingPayload,
  TRANSFER_OUT_MAX,
  TRANSFER_TIMEOUT_DEFAULT_MS,
  TRANSFER_TIMEOUT_MAX_MS,
  TRANSFER_TIMEOUT_MIN_MS,
  transferPayload,
  transformPayload,
  type Bearing,
  type Caps,
  type CatchEvent,
  type CatchFilter,
  type CatchState,
  type ClipEntry,
  type ClipPacketTrigger,
  type ClipStatus,
  type ClipTrigger,
  type DecodedFrame,
  type DeviceInfo,
  type EmitPace,
  type FirmwareInfo,
  type Health,
  type Output,
  type PadMove,
  type ImperfectStatus,
  type Locks,
  type LockTarget,
  type LogLine,
  type PatchEntry,
  type PatchSet,
  type Rate,
  type Render,
  type RewriteRule,
  type RewriteTable,
  type Spread,
  type Stats,
  type TransferChunk,
  type TransferResult,
  type Transform,
  type TransformTable,
  type Version,
  UPD_ACK,
  UPD_NAMES,
  UPD_OK,
  UPD_READY,
  UPD_RESP_LEN,
  UPD_STAGED,
  UPD_BUSY,
} from '../protocol';
import { isWebSerialSupported } from './support';
import { canUpdate } from './wire';

export const CTRL_BAUD = 6_000_000;
// Firmware before 3.4.0 runs the control link at 4 Mbaud, and has to stay reachable to be updated.
export const CTRL_BAUDS = [CTRL_BAUD, 4_000_000] as const;
export const WCH_VID = 0x1a86;
export const CH343_PID = 0x55d3;
export const ESP_ROM_VID = 0x303a;

const HANDSHAKE_ATTEMPTS = 5;
const HANDSHAKE_TIMEOUT_MS = 250;
// How often the read loop checks for a frame whose end never came.
const CUT_TICK_MS = 50;
const DEFAULT_QUERY_TIMEOUT_MS = 500;

export class QueryTimeoutError extends Error {
  constructor() {
    super('no reply from the box before the query timed out');
    this.name = 'QueryTimeoutError';
  }
}

// A reply in a layout this build doesn't decode.
export class UnreadableReplyError extends Error {
  constructor(what: string) {
    super(`the box's reply to ${what} is in a layout this page does not read`);
    this.name = 'UnreadableReplyError';
  }
}

// The port opens but every read fails at once, as Chromium does after another program (pyserial) left the
// tty's read minimum at 0. Only a replug clears it from the browser.
export class UnreadablePortError extends Error {
  constructor() {
    super('the port opens but cannot be read');
    this.name = 'UnreadablePortError';
  }
}

// This page's last use of the port hasn't closed: the driver is still holding it.
export class PortStuckError extends Error {
  constructor() {
    super('The port has not closed');
    this.name = 'PortStuckError';
  }
}

export const CLOSE_STEP_MS = 1000;
export const OPEN_TRIES_MS = 2000;
const OPEN_RETRY_MS = 200;
// A driver that never answers an open.
export const OPEN_LIMIT_MS = 5000;

// False when `p` is still pending after `ms`.
function settles(p: Promise<unknown> | null | undefined, ms = CLOSE_STEP_MS): Promise<boolean> {
  return new Promise((resolve) => {
    if (!p) return resolve(true);
    const t = setTimeout(() => resolve(false), ms);
    const done = () => {
      clearTimeout(t);
      resolve(true);
    };
    p.then(done, done);
  });
}

// A page that was just reloaded or closed lets go of its port a moment later, so a refused open is tried again.
async function openPort(port: SerialPort, baudRate: number): Promise<void> {
  const until = Date.now() + OPEN_TRIES_MS;
  for (;;) {
    try {
      const opened = port.open({ baudRate });
      if (!(await settles(opened, OPEN_LIMIT_MS))) {
        void opened.then(() => port.close()).catch(() => undefined);
        throw new PortStuckError();
      }
      return await opened;
    } catch (e) {
      const name = (e as { name?: unknown } | null)?.name;
      const ours = name === 'InvalidStateError';
      if (!ours && name !== 'NetworkError') throw e;
      if ((port as { connected?: boolean }).connected === false) throw e;
      if (Date.now() >= until) throw ours ? new PortStuckError() : e;
      if (ours) void port.close().catch(() => undefined);
    }
    await new Promise((r) => setTimeout(r, OPEN_RETRY_MS));
  }
}

export class NoReplyError extends Error {
  constructor(what = 'the version handshake') {
    super(`no reply to ${what}`);
    this.name = 'NoReplyError';
  }
}

// A TRANSFER_RESP chunk went missing, so the reply has a gap where its bytes belong.
export class TransferReplyLostError extends Error {
  constructor() {
    super("part of the transfer reply was lost between the box's chips or on the control link");
    this.name = 'TransferReplyLostError';
  }
}

/** The box refused an update op (§4.16); `arg` is that status's argument. */
const UPDATE_DOING: Record<number, string> = {
  0x00: 'Starting the transfer',
  0x01: 'Sending the firmware',
  0x02: 'Finishing the transfer',
  0x03: 'Cancelling the transfer',
  0x04: 'Activating',
};

// Why it was refused, and what to do where that isn't obvious.
function updateReason(op: number, status: number, arg: number): string {
  switch (status) {
    case 0x10: return 'an update is already open on that chip.';
    case 0x11: return 'the box has one firmware slot. It needs a ROM-download flash first.';
    case 0x12: return `the image is too big. A slot holds ${arg} bytes.`;
    case 0x13: return `a chunk went missing. The box wanted ${arg}.`;
    case 0x14: return `the flash write failed (error ${arg}).`;
    case 0x15: return 'the image was corrupted in transit. Try again.';
    case 0x16: return `that is not a bootable image (error ${arg}).`;
    case 0x17: return 'the USB3 chip is not reachable.';
    case 0x18: return op === 0x04
      ? 'the USB3 chip did not come back. Power cycle the box.'
      : 'the box stopped answering and dropped the transfer.';
    case 0x19: return 'nothing is staged.';
    // Usually the op the box expected; a short END carries the bytes missing, a bad chunk its limit.
    case 0x1a:
      if (op === 0x02 && arg > 0) return `the image ended ${arg} bytes short.`;
      if (op === 0x01 && arg === OTA_CHUNK) return `a chunk was outside 1-${arg} bytes.`;
      return `out of order. The box wanted op ${arg}.`;
    case 0x1b: return 'a chip is still verifying its new firmware. Try again in a few seconds.';
    case 0x1c: return 'refused before writing, so anything staged is untouched.';
    default: return `${UPD_NAMES[status] ?? status} (arg ${arg}).`;
  }
}

export class UpdateError extends Error {
  constructor(
    readonly op: number,
    readonly status: number,
    readonly arg: number,
  ) {
    super(`${UPDATE_DOING[op] ?? `Update op ${op}`} failed: ${updateReason(op, status, arg)}`);
    this.name = 'UpdateError';
  }
}

interface UpdateResp {
  op: number;
  target: number;
  status: number;
  arg: number;
}

/** One update op's budget. BEGIN erases the whole slot before it answers. */
const UPDATE_OP_TIMEOUT_MS = 20_000;
/** ACTIVATE reboots the host chip and waits for it back on the link before the device chip follows. */
const ACTIVATE_TIMEOUT_MS = 60_000;
/** Outlasts the USB3 chip's 40 s probation, which is the longer of the two. */
export const CONFIRM_TIMEOUT_MS = 55_000;
/** Replies held for a waiter that has not registered yet. A window is 16 frames; this is slack. */
const UPDATE_BACKLOG_MAX = 64;

export class BadProtoVerError extends Error {
  constructor(readonly version: Version) {
    super(
      `unsupported protocol version ${version.protoVer} (updates need ${MIN_PROTO_VER} or later)`,
    );
    this.name = 'BadProtoVerError';
  }
}

export { canUpdate, speaksCurrentWire } from './wire';

export interface SerialLinkEvents {
  onLog?: (line: LogLine) => void;
  onClose?: (reason?: Error) => void;
  onVersionHello?: (version: Version) => void;
  // An unsolicited CATCH event; `seq` is the box's rolling event counter.
  onEvent?: (ev: CatchEvent, seq: number) => void;
}

interface Pending {
  what: number;
  resolve: (payload: Uint8Array) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

interface TransferWaiter {
  ep: number;
  chunks: TransferChunk[];
  resolve: (result: TransferResult) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

/** Added to the box's wait on the real device: the last chunk still crosses the inter-chip link and the control port. */
const TRANSFER_REPLY_MARGIN_MS = 2000;

// The browser's port chooser. `all` drops the USB ID filter: a call with no options lists every port.
async function requestPort(filters: SerialPortFilter[], all: boolean): Promise<SerialPort> {
  if (!isWebSerialSupported()) {
    throw new Error('Web Serial is not supported in this browser');
  }
  return all ? navigator.serial.requestPort() : navigator.serial.requestPort({ filters });
}

// The chooser filtered to the CH343 control link.
export const requestMediusPort = (all = false) => requestPort([{ usbVendorId: WCH_VID, usbProductId: CH343_PID }], all);

// The chooser filtered to an ESP32-S3 in ROM download mode, over the chip's USB port.
export const requestRomPort = (all = false) => requestPort([{ usbVendorId: ESP_ROM_VID }], all);

// The chooser with no USB ID filter, for a page that acts on whichever port is picked.
export const requestAnyPort = () => requestPort([], true);

export class SerialLink {
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private readLoop: Promise<void> | null = null;
  private writeChain: Promise<void> = Promise.resolve();
  private pending = new Map<number, Pending>();
  // TRANSFER_RESP waiters, keyed by the SEQ the reply echoes (§3.14).
  private transferWaiters = new Map<number, TransferWaiter>();
  // UPDATE_RESP waiters, keyed by op: one acknowledgement answers a window of DATA frames and carries
  // a separate rolling SEQ.
  private updateWaiters = new Map<number, (r: UpdateResp | null, cause?: Error) => void>();
  // Replies that beat their waiter; dropping them loses refusals raised inside a credit window.
  private updateBacklog: UpdateResp[] = [];
  private seq = 1;
  // CLIP_APPEND's separate SEQ; see `clipAppend`.
  private clipSeq = 0;
  private opened = false;
  private closing = false;
  // Date.now() of the last frame; 0 before any.
  lastRxAt = 0;
  // Set when the read loop died on an error rather than a close.
  private readFailed = false;

  constructor(
    private readonly port: SerialPort,
    private readonly events: SerialLinkEvents = {},
  ) {}

  // The underlying Web Serial port, kept to reconnect once an update restarts the box.
  get serialPort(): SerialPort {
    return this.port;
  }

  async open(baudRate: number = CTRL_BAUD): Promise<void> {
    if (this.opened) throw new Error('link already opened');
    this.opened = true;
    // Adopt a port that is already open rather than opening it again.
    if (!this.port.readable || !this.port.writable) await openPort(this.port, baudRate);
    // Deasserted like the reference client; DTR/RTS reset neither chip (measured 2026-09-26).
    try {
      await this.port.setSignals({ dataTerminalReady: false, requestToSend: false });
    } catch {
      // Not all platforms support setSignals; the CH343 link tolerates either way.
    }
    this.writer = this.port.writable ? this.port.writable.getWriter() : null;
    this.readLoop = this.runReadLoop();
  }

  async handshake(): Promise<Version> {
    for (let i = 0; i < HANDSHAKE_ATTEMPTS; i++) {
      try {
        const version = await this.queryVersion(HANDSHAKE_TIMEOUT_MS);
        // Below MIN_PROTO_VER there is no UPDATE to reach. From MIN_PROTO_VER on a box connects, and is
        // update-only unless it speaks this page's wire.
        if (!canUpdate(version)) throw new BadProtoVerError(version);
        return version;
      } catch (e) {
        if (e instanceof BadProtoVerError) throw e;
        // No later attempt reads anything either.
        if (this.readFailed) throw new UnreadablePortError();
        // A timeout often means a prior client left the box's decoder wedged mid-frame; flush it and
        // retry. Firmware drops a stale partial frame by itself after 50 ms, except 3.4.0-3.4.3, where only
        // this flush clears it.
        await this.flushPeerDecoder();
      }
    }
    throw new NoReplyError();
  }

  // 600 zero bytes complete the largest stuck frame (512 + overhead), which fails CRC; 0x00 is never a
  // SOF, so the decoder ends idle. Harmless on a healthy box.
  // Best-effort: the handshake retries whatever comes of it, unless the driver never takes the write.
  private async flushPeerDecoder(): Promise<void> {
    if (!(await settles(this.send(new Uint8Array(600))))) throw new PortStuckError();
  }

  async queryVersion(timeoutMs?: number): Promise<Version> {
    const resp = parseResp(await this.query(Q_VERSION, timeoutMs));
    if (resp?.kind !== 'version') throw new Error('unexpected reply to VERSION query');
    return resp.version;
  }

  async queryHealth(timeoutMs?: number): Promise<Health> {
    const resp = parseResp(await this.query(Q_HEALTH, timeoutMs));
    if (resp?.kind !== 'health') throw new Error('unexpected reply to HEALTH query');
    return resp.health;
  }

  async queryDeviceInfo(timeoutMs?: number): Promise<DeviceInfo> {
    const resp = parseResp(await this.query(Q_DEVICE_INFO, timeoutMs));
    if (resp?.kind !== 'deviceInfo') throw new Error('unexpected reply to DEVICE_INFO query');
    return resp.deviceInfo;
  }

  async queryCaps(timeoutMs?: number): Promise<Caps> {
    const resp = parseResp(await this.query(Q_CAPS, timeoutMs));
    if (resp?.kind !== 'caps') throw new Error('unexpected reply to CAPS query');
    return resp.caps;
  }

  async queryRate(timeoutMs?: number): Promise<Rate> {
    const resp = parseResp(await this.query(Q_RATE, timeoutMs));
    if (resp?.kind !== 'rate') throw new Error('unexpected reply to RATE query');
    return resp.rate;
  }

  async queryStats(timeoutMs?: number): Promise<Stats> {
    const resp = parseResp(await this.query(Q_STATS, timeoutMs));
    if (resp?.kind !== 'stats') throw new Error('unexpected reply to STATS query');
    return resp.stats;
  }

  async queryLocks(timeoutMs?: number): Promise<Locks> {
    const resp = parseResp(await this.query(Q_LOCKS, timeoutMs));
    if (resp?.kind !== 'locks') throw new Error('unexpected reply to LOCKS query');
    return resp.locks;
  }

  // The CATCH table (§4.9): drop counts, the cross-chip clock estimate and the entries.
  async queryCatch(timeoutMs?: number): Promise<CatchState> {
    const resp = parseResp(await this.query(Q_CATCH, timeoutMs));
    if (resp?.kind !== 'catch') throw new Error('unexpected reply to CATCH query');
    return resp.catch;
  }

  async queryImperfect(timeoutMs?: number): Promise<ImperfectStatus> {
    const resp = parseResp(await this.queryOption(OPT_IMPERFECT, timeoutMs));
    if (resp?.kind !== 'imperfect') throw new Error('unexpected reply to OPTIONS(IMPERFECT) query');
    return resp.imperfect;
  }

  // The movement-riding window in milliseconds (§4.14); 0 means off.
  async queryMovementRiding(timeoutMs?: number): Promise<number> {
    const resp = parseResp(await this.queryOption(OPT_MOVE_RIDE, timeoutMs));
    if (resp?.kind !== 'movementRiding') throw new Error('unexpected reply to OPTIONS(MOVE_RIDE) query');
    return resp.windowMs;
  }

  // The bearing (§4.14): the window the With/Against directions are held over, and how it is read.
  async queryBearing(timeoutMs?: number): Promise<Bearing> {
    const resp = parseResp(await this.queryOption(OPT_BEARING, timeoutMs));
    if (resp?.kind !== 'bearing') throw new Error('unexpected reply to OPTIONS(BEARING) query');
    return resp.bearing;
  }

  // The emit-rate pacing option (§4.14): the mode, the configured fixed rate, and the rate in effect.
  async queryEmitPace(timeoutMs?: number): Promise<EmitPace> {
    const resp = parseResp(await this.queryOption(OPT_EMIT, timeoutMs));
    if (resp?.kind !== 'emitPace') throw new Error('unexpected reply to OPTIONS(EMIT) query');
    return resp.emit;
  }

  reboot(target: RebootTarget): Promise<void> {
    return this.send(encode(FrameType.RebootDl, this.nextSeq(), rebootPayload(target)));
  }

  led(target: LedTarget, mode: LedMode, level: number): Promise<void> {
    return this.send(encode(FrameType.Led, this.nextSeq(), ledPayload(target, mode, level)));
  }

  // Weigh native input on a target and direction (§3.8).
  scale(target: LockTarget, direction: Direction, scale: number): Promise<void> {
    // The box drops these with no reply.
    if (!isWeighed(target) && (isRelativeDirection(direction) || scale < 0)) {
      return Promise.reject(new Error('that input is down or up, so it has no bearing and nothing to reverse'));
    }
    return this.send(
      encode(FrameType.Lock, this.nextSeq(), lockPayload(target.cls, target.id, direction, scale)),
    );
  }

  lock(target: LockTarget, direction: Direction): Promise<void> {
    return this.scale(target, direction, LOCK_SCALE_BLOCK);
  }

  // Direction.Both clears every direction of the target, With and Against included.
  unlock(target: LockTarget, direction: Direction): Promise<void> {
    return this.scale(target, direction, LOCK_SCALE_PASS);
  }

  // Move the cursor (§3.1). Relative, in the cloned mouse's units.
  moveRel(dx: number, dy: number, flags = 0): Promise<void> {
    return this.send(encode(FrameType.Move, this.nextSeq(), moveCursorPayload(dx, dy, flags)));
  }

  // Scroll the wheel (§3.1), in detents, same carry behaviour as `moveRel`.
  wheel(dz: number, flags = 0): Promise<void> {
    return this.send(encode(FrameType.Move, this.nextSeq(), moveWheelPayload(dz, flags)));
  }

  // Pan horizontally (§3.1, AC Pan), in detents, same carry behaviour as `wheel`. + = right.
  pan(dpan: number, flags = 0): Promise<void> {
    return this.send(encode(FrameType.Move, this.nextSeq(), movePanPayload(dpan, flags)));
  }

  // Movement riding bypassed (§3.1, MV_F_NOW): the delta is emitted on the next report.
  moveRelNow(dx: number, dy: number): Promise<void> {
    return this.moveRel(dx, dy, MV_F_NOW);
  }

  wheelNow(dz: number): Promise<void> {
    return this.wheel(dz, MV_F_NOW);
  }

  panNow(dpan: number): Promise<void> {
    return this.pan(dpan, MV_F_NOW);
  }

  // Emit the motion the box is holding for a ride, now, ignoring the ride window (§3.1, MV_F_FLUSH).
  flushMotion(): Promise<void> {
    return this.moveRel(0, 0, MV_F_FLUSH);
  }

  // Drop the motion the box is holding for a ride (§3.1, MV_F_DISCARD).
  discardMotion(): Promise<void> {
    return this.moveRel(0, 0, MV_F_DISCARD);
  }

  // Inject a mouse button by semantic id (§3.2, class button), tri-state action (0/1/2).
  button(id: number, action: number): Promise<void> {
    return this.send(encode(FrameType.Inject, this.nextSeq(), injectPayload(INJ_BTN, id, action)));
  }

  // Inject any momentary usage (§3.2), whatever its class.
  inject(cls: number, id: number, action: number): Promise<void> {
    return this.send(encode(FrameType.Inject, this.nextSeq(), injectPayload(cls, id, action)));
  }

  // Move a controller's stick, trigger, sensor or finger to a value that stays until the next move (§3.1).
  movePad(move: PadMove, flags = 0): Promise<void> {
    const payload = padMovePayload(move, flags);
    if (!payload) return Promise.reject(new Error('the box would refuse that move'));
    return this.send(encode(FrameType.Move, this.nextSeq(), payload));
  }

  // Set what the device is told, whatever the game writes, or release it to the game's value (§3.17).
  output(o: Output): Promise<void> {
    const payload = outputPayload(o);
    if (!payload) return Promise.reject(new Error('the box would refuse that output'));
    return this.send(encode(FrameType.Output, this.nextSeq(), payload));
  }

  // The box-wide safety clear (§3.4).
  reset(): Promise<void> {
    return this.send(encode(FrameType.Reset, this.nextSeq(), new Uint8Array([0])));
  }

  // The same release, then the box erases its persistent store and reboots (§3.4), dropping the link.
  factoryReset(): Promise<void> {
    return this.send(encode(FrameType.Reset, this.nextSeq(), new Uint8Array([RST_F_NVS])));
  }

  // Inject a keyboard key or modifier by HID keycode (§3.2, class key), tri-state action (0/1/2).
  key(usage: number, action: number): Promise<void> {
    return this.send(encode(FrameType.Inject, this.nextSeq(), injectPayload(INJ_KEY, usage, action)));
  }

  // Inject a media key by 16-bit Consumer usage (§3.2, class media), tri-state action (0/1/2).
  consumer(usage: number, action: number): Promise<void> {
    return this.send(
      encode(FrameType.Inject, this.nextSeq(), injectPayload(INJ_MEDIA, usage, action)),
    );
  }

  // Add one CATCH table entry (§3.9); events arrive on `onEvent`.
  catch(filter: CatchFilter): Promise<void> {
    return this.send(
      encode(
        FrameType.Catch,
        this.nextSeq(),
        catchPayload(filter.cls, filter.id, filter.dir, 1, filter.capture),
      ),
    );
  }

  // Matches on (class, id, dir); the box ignores the capture length.
  unsubscribeCatch(filter: CatchFilter): Promise<void> {
    return this.send(
      encode(
        FrameType.Catch,
        this.nextSeq(),
        catchPayload(filter.cls, filter.id, filter.dir, 0, filter.capture),
      ),
    );
  }

  // Clear the whole table in one frame: the all-classes wildcard with state 0.
  uncatch(): Promise<void> {
    return this.unsubscribeCatch(filterEverything());
  }

  // Imperfect clones and the advanced control layer (§3.10), persisted. The device chip reboots to
  // re-clone a device that needs it, and re-presents the clone when the served patch set changes.
  allowImperfectClones(allow: boolean): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), imperfectPayload(allow)));
  }

  // Set movement riding (§3.10): a window in milliseconds, or 0 to turn it off.
  setMovementRiding(windowMs: number): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), moveRidePayload(windowMs)));
  }

  // Set emit-rate pacing and the forced wire rate (§3.10).
  setEmitPace(mode: EmitMode, rateHz = 0, forceHz = 0): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), emitPayload(mode, rateHz, forceHz)));
  }

  // Set the bearing (§3.10, §3.12): what the With/Against lock directions are measured against.
  setBearing(windowMs: number, mode: BearingMode = BearingMode.PerAxis): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), bearingPayload(windowMs, mode)));
  }

  // The rendered texture (§3.10). `full` puts native motion through the model too, adding its
  // latency; off by default.
  setRender(mode: RenderMode, full: boolean): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), renderPayload(mode, full)));
  }

  // The render mode and whether a profile is learned (§4.14); nothing renders until one is.
  async queryRender(timeoutMs?: number): Promise<Render> {
    const resp = parseResp(await this.queryOption(OPT_RENDER, timeoutMs));
    if (resp?.kind !== 'render') throw new Error('unexpected reply to OPTIONS(RENDER) query');
    return resp.render;
  }

  // Share of the command interval an injected delta is released across (§3.10). 0 = next report;
  // >100 overlaps. Persisted.
  setSpread(percent: number): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), spreadPayload(percent)));
  }

  // The percent and the release interval (§4.14), 0 until learned from MOVE arrivals.
  async querySpread(timeoutMs?: number): Promise<Spread> {
    const resp = parseResp(await this.queryOption(OPT_SPREAD, timeoutMs));
    if (resp?.kind !== 'spread') throw new Error('unexpected reply to OPTIONS(SPREAD) query');
    return resp.spread;
  }

  // Exact polling (§3.10): on polls the real device in step with the PC's reads, off polls every IN
  // endpoint every frame. Applies at once; persisted.
  setExactPolling(on: boolean): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), exactPollingPayload(on)));
  }

  async queryExactPolling(timeoutMs?: number): Promise<boolean> {
    const resp = parseResp(await this.queryOption(OPT_EXACT_POLL, timeoutMs));
    if (resp?.kind !== 'exactPolling') throw new Error('unexpected reply to OPTIONS(EXACT_POLL) query');
    return resp.on;
  }

  // The clip engine's state, ring accounting, held usages, and stored configuration (§4.15).
  async queryClip(timeoutMs?: number): Promise<ClipStatus> {
    const resp = parseResp(await this.query(Q_CLIP, timeoutMs));
    if (resp?.kind !== 'clip') throw new UnreadableReplyError('the CLIP query');
    return resp.clip;
  }

  // The clip's trigger bindings except packet triggers, which `queryClip` lists (§4.15).
  async queryClipTriggers(timeoutMs?: number): Promise<ClipTrigger[]> {
    const resp = parseResp(await this.query(Q_CLIP_TRIGGERS, timeoutMs));
    if (resp?.kind !== 'clipTriggers') throw new UnreadableReplyError('the CLIP_TRIGGERS query');
    return resp.triggers;
  }

  // CLIP_APPEND has a separate SEQ: the box faults on any gap, and every query advances the shared one.
  // No backpressure: an overflowing append faults, so check `freeBytes`. Dropped with no reply while
  // no clone is up, and after FINALIZE on a retained clip (§3.11).
  async clipAppend(entries: ClipEntry[]): Promise<void> {
    // Split on entry boundaries only: the ring has no framing, so a cut entry misaligns the rest.
    const batches: ClipEntry[][] = [];
    let batch: ClipEntry[] = [];
    let size = 0;
    for (const e of entries) {
      const b = encodeClipEntry(e);
      if (!b) throw new Error('clip entries could not be encoded');
      if (batch.length > 0 && size + b.length > MAX_PAYLOAD) {
        batches.push(batch);
        batch = [];
        size = 0;
      }
      batch.push(e);
      size += b.length;
    }
    if (batch.length > 0) batches.push(batch);
    // Encode every batch first, so a failure can't leave half a clip loaded.
    const frames = batches.map(clipAppendPayload);
    if (frames.some((f) => f === null)) throw new Error('clip entries could not be encoded');
    for (const payload of frames as Uint8Array[]) {
      await this.send(encode(FrameType.ClipAppend, this.clipSeq, payload));
      // Advanced only once sent, or the next append would read as a lost one.
      this.clipSeq = (this.clipSeq + 1) & 0xff;
    }
  }

  // One clip engine verb (§3.11); ignored with no clone up, since the clone's frame clock drives it.
  clipCtrl(op: ClipOp): Promise<void> {
    return this.send(encode(FrameType.ClipCtrl, this.nextSeq(), clipCtrlPayload(op)));
  }

  // Write one clip scalar setting (§3.11): autolock scope, loop, retain, or ride.
  clipSet(id: number, value: number): Promise<void> {
    return this.send(encode(FrameType.ClipSet, this.nextSeq(), clipSetPayload(id, value)));
  }

  // Add or overwrite a trigger binding (§3.11), keyed by (class, id, edge) and the sign of the level.
  clipTrigger(trigger: ClipTrigger): Promise<void> {
    return this.send(
      encode(FrameType.ClipTrigger, this.nextSeq(), clipTriggerPayload(trigger, true)),
    );
  }

  // Only the key is read.
  clipUntrigger(trigger: ClipTrigger): Promise<void> {
    return this.send(
      encode(FrameType.ClipTrigger, this.nextSeq(), clipTriggerPayload(trigger, false)),
    );
  }

  // CLIP_TRIGGER with a traffic class (§3.11), keyed by the address, match and mask.
  clipPacketTrigger(trigger: ClipPacketTrigger): Promise<void> {
    const payload = clipPacketTriggerPayload(trigger, true);
    if (!payload) return Promise.reject(new Error('the box would refuse that packet trigger'));
    return this.send(encode(FrameType.ClipTrigger, this.nextSeq(), payload));
  }

  // Remove a packet trigger. Only its key is read: class, id, direction, match and mask.
  clipPacketUntrigger(trigger: ClipPacketTrigger): Promise<void> {
    const payload = clipPacketTriggerPayload(trigger, false);
    if (!payload) return Promise.reject(new Error('that key names no packet trigger'));
    return this.send(encode(FrameType.ClipTrigger, this.nextSeq(), payload));
  }

  // Clear the input bindings and the packet triggers in one frame (§3.11).
  clipClearTriggers(): Promise<void> {
    return this.send(encode(FrameType.ClipTrigger, this.nextSeq(), clearClipTriggersPayload()));
  }

  // The box name (§3.10): 1..32 printable ASCII bytes. Persisted, no reboot.
  setName(name: string): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), namePayload(name)));
  }

  // Reverts to the synthesised "Medius-XXXX" default (§3.10). Persisted.
  clearName(): Promise<void> {
    return this.send(encode(FrameType.Option, this.nextSeq(), clearNamePayload()));
  }

  // Advanced control layer (§3.14), in the CATCH (class, id, dir) space, gated on OPTION(IMPERFECT).

  // Bytes verbatim on a cloned endpoint: IN reaches the game PC, OUT the device.
  raw(epNum: number, dir: number, bytes: Uint8Array): Promise<void> {
    return this.send(encode(FrameType.Raw, this.nextSeq(), rawPayload(epNum, dir, bytes)));
  }

  // One control transfer on the real device, which the box waits `timeoutMs` on; `out` is an OUT data stage.
  transfer(
    ep: number,
    bmRequestType: number,
    bRequest: number,
    wValue: number,
    wIndex: number,
    wLength: number,
    out: Uint8Array = new Uint8Array(0),
    timeoutMs = TRANSFER_TIMEOUT_DEFAULT_MS,
  ): Promise<TransferResult> {
    if (!Number.isInteger(timeoutMs) || timeoutMs < TRANSFER_TIMEOUT_MIN_MS || timeoutMs > TRANSFER_TIMEOUT_MAX_MS) {
      return Promise.reject(
        new RangeError(`a transfer waits ${TRANSFER_TIMEOUT_MIN_MS}-${TRANSFER_TIMEOUT_MAX_MS} ms, not ${timeoutMs}`),
      );
    }
    if (out.length > TRANSFER_OUT_MAX) {
      return Promise.reject(new RangeError(`an OUT data stage is at most ${TRANSFER_OUT_MAX} bytes, not ${out.length}`));
    }
    const seq = this.nextSeq();
    const frame = encode(
      FrameType.Transfer,
      seq,
      transferPayload(ep, timeoutMs, bmRequestType, bRequest, wValue, wIndex, wLength, out),
    );
    return new Promise<TransferResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.transferWaiters.delete(seq);
        reject(new QueryTimeoutError());
      }, timeoutMs + TRANSFER_REPLY_MARGIN_MS);
      this.transferWaiters.set(seq, { ep: ep & 0xff, chunks: [], resolve, reject, timer });
      this.send(frame).catch((err) => {
        clearTimeout(timer);
        this.transferWaiters.delete(seq);
        reject(err as Error);
      });
    });
  }

  // Keyed by (class, id, dir, match, mask); an identical set is a no-op (§3.14).
  setRewrite(rule: RewriteRule): Promise<void> {
    return this.send(encode(FrameType.Rewrite, this.nextSeq(), rewritePayload(rule, 1)));
  }

  // Matched on the key; action and payload are ignored.
  removeRewrite(rule: RewriteRule): Promise<void> {
    return this.send(encode(FrameType.Rewrite, this.nextSeq(), rewritePayload(rule, 0)));
  }

  // Clear the whole rewrite table in one frame (the any-class, any-id, state-0 sentinel).
  clearRewrite(): Promise<void> {
    return this.send(encode(FrameType.Rewrite, this.nextSeq(), clearRewritePayload()));
  }

  // The rewrite table (§4.17).
  async queryRewrite(timeoutMs?: number): Promise<RewriteTable> {
    const resp = parseResp(await this.query(Q_REWRITE, timeoutMs));
    if (resp?.kind !== 'rewrite') throw new Error('unexpected reply to REWRITE query');
    return resp.rewrite;
  }

  // One rule in full (§4.17); the reply replays as a set.
  async queryRewriteEntry(index: number, timeoutMs?: number): Promise<RewriteRule> {
    const resp = parseResp(
      await this.queryRaw(
        Q_REWRITE_ENTRY,
        queryEntryPayload(Q_REWRITE_ENTRY, index),
        timeoutMs ?? DEFAULT_QUERY_TIMEOUT_MS,
      ),
    );
    if (resp?.kind !== 'rewriteEntry') throw new Error('unexpected reply to REWRITE_ENTRY query');
    return resp.rule;
  }

  // Stored regardless of the opt-in, applied only under it; empty `bytes` removes that key (§3.14).
  setPatch(
    section: PatchSection,
    cfg: number,
    index: number,
    offset: number,
    bytes: Uint8Array,
  ): Promise<void> {
    return this.send(
      encode(FrameType.Patch, this.nextSeq(), patchPayload(section, cfg, index, offset, bytes)),
    );
  }

  // Remove the patch at a (section, cfg, index, offset) key (a zero-length set).
  removePatch(section: PatchSection, cfg: number, index: number, offset: number): Promise<void> {
    return this.setPatch(section, cfg, index, offset, new Uint8Array(0));
  }

  // Re-presents the clone with the stored set when it differs (a game PC replug). Needs the opt-in.
  applyPatch(): Promise<void> {
    return this.send(encode(FrameType.Patch, this.nextSeq(), patchApplyPayload()));
  }

  // A clone serving patches is re-presented without them.
  clearPatch(): Promise<void> {
    return this.send(encode(FrameType.Patch, this.nextSeq(), patchClearPayload()));
  }

  // The descriptor-patch set (§4.17).
  async queryPatches(timeoutMs?: number): Promise<PatchSet> {
    const resp = parseResp(await this.query(Q_PATCHES, timeoutMs));
    if (resp?.kind !== 'patches') throw new Error('unexpected reply to PATCHES query');
    return resp.patches;
  }

  // One patch in full (§4.17).
  async queryPatchEntry(index: number, timeoutMs?: number): Promise<PatchEntry> {
    const resp = parseResp(
      await this.queryRaw(
        Q_PATCH_ENTRY,
        queryEntryPayload(Q_PATCH_ENTRY, index),
        timeoutMs ?? DEFAULT_QUERY_TIMEOUT_MS,
      ),
    );
    if (resp?.kind !== 'patchEntry') throw new Error('unexpected reply to PATCH_ENTRY query');
    return resp.patch;
  }

  // Keyed by (source, dest) (§3.15). Faithful and ungated.
  setTransform(t: Transform): Promise<void> {
    return this.send(encode(FrameType.Transform, this.nextSeq(), transformPayload(t, 1)));
  }

  // Matched on (source, dest); the op is ignored.
  removeTransform(t: Transform): Promise<void> {
    return this.send(encode(FrameType.Transform, this.nextSeq(), transformPayload(t, 0)));
  }

  // Clear the whole transform table in one frame (the any-class, any-id, state-0 sentinel).
  clearTransforms(): Promise<void> {
    return this.send(encode(FrameType.Transform, this.nextSeq(), clearTransformPayload()));
  }

  // The transform table (§4.18), in installation order.
  async queryTransforms(timeoutMs?: number): Promise<TransformTable> {
    const resp = parseResp(await this.query(Q_TRANSFORMS, timeoutMs));
    if (resp?.kind !== 'transforms') throw new Error('unexpected reply to TRANSFORMS query');
    return resp.transforms;
  }

  async close(): Promise<void> {
    this.closing = true;
    this.failAll(new Error('link closed'));
    const { reader, writer } = this;
    await settles(reader?.cancel());
    await settles(this.readLoop);
    // A write the driver never finishes would hold the port until the page is closed.
    if (!(await settles(this.writeChain))) await settles(writer?.abort());
    for (const lock of [writer, reader]) {
      try {
        lock?.releaseLock();
      } catch {
        // already released
      }
    }
    this.writer = null;
    this.reader = null;
    const closed = this.port.close();
    if (!(await settles(closed))) throw new PortStuckError();
    // Not swallowed: the next open() must know, and can adopt the port.
    await closed;
  }

  private query(what: number, timeoutMs = DEFAULT_QUERY_TIMEOUT_MS): Promise<Uint8Array> {
    return this.queryRaw(what, queryPayload(what), timeoutMs);
  }

  // The reply leads with Q_OPTIONS; the SEQ tells concurrent option reads apart.
  private queryOption(id: number, timeoutMs = DEFAULT_QUERY_TIMEOUT_MS): Promise<Uint8Array> {
    return this.queryRaw(Q_OPTIONS, new Uint8Array([Q_OPTIONS, id]), timeoutMs);
  }

  private queryRaw(what: number, request: Uint8Array, timeoutMs: number): Promise<Uint8Array> {
    const seq = this.nextSeq();
    const frame = encode(FrameType.Query, seq, request);
    return new Promise<Uint8Array>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(seq);
        reject(new QueryTimeoutError());
      }, timeoutMs);
      this.pending.set(seq, { what, resolve, reject, timer });
      this.send(frame).catch((err) => {
        clearTimeout(timer);
        this.pending.delete(seq);
        reject(err as Error);
      });
    });
  }

  // One cached writer, so concurrent callers can't race on getWriter() or interleave frames.
  private send(frame: Uint8Array): Promise<void> {
    const run = this.writeChain.then(() => {
      if (!this.writer) throw new Error('serial port is not writable');
      return this.writer.write(frame);
    });
    this.writeChain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private nextSeq(): number {
    const s = this.seq;
    this.seq = (this.seq + 1) & 0xff;
    // SEQ 0 is reserved for the box's unsolicited VERSION boot hello.
    if (this.seq === 0) this.seq = 1;
    return s;
  }

  private async runReadLoop(): Promise<void> {
    const dec = new FrameDecoder();
    const onFrame = (f: DecodedFrame) => this.onFrame(f);
    // Two quiet ticks: a busy page can run one late timer before it takes the bytes already waiting.
    let quiet = 0;
    const cut = setInterval(() => {
      quiet += 1;
      if (quiet >= 2) dec.idle(onFrame);
    }, CUT_TICK_MS);
    let dropErr: Error | undefined;
    while (!this.closing && this.port.readable) {
      const reader = this.port.readable.getReader();
      this.reader = reader;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (!value?.length) continue;
          quiet = 0;
          dec.feed(value, onFrame);
        }
      } catch (e) {
        dropErr = e as Error;
        this.readFailed = true;
        break;
      } finally {
        try {
          reader.releaseLock();
        } catch {
          // ignore
        }
        this.reader = null;
      }
    }
    clearInterval(cut);
    if (!this.closing) {
      this.failAll(dropErr ?? new Error('serial link closed'));
      this.events.onClose?.(dropErr);
    }
  }

  private onFrame(f: DecodedFrame): void {
    this.lastRxAt = Date.now();
    if (f.ty === FrameType.Resp) {
      const p = this.pending.get(f.seq);
      // A solicited reply must match both SEQ and the request's selector byte.
      if (p && f.payload.length > 0 && f.payload[0] === p.what) {
        clearTimeout(p.timer);
        this.pending.delete(f.seq);
        p.resolve(f.payload);
        return;
      }
      const resp = parseResp(f.payload);
      if (resp?.kind === 'version') this.events.onVersionHello?.(resp.version);
      return;
    }
    if (f.ty === FrameType.UpdateResp) {
      if (f.payload.length >= UPD_RESP_LEN) {
        const op = f.payload[0];
        const resp: UpdateResp = {
          op,
          target: f.payload[1],
          status: f.payload[2],
          arg:
            (f.payload[3] |
              (f.payload[4] << 8) |
              (f.payload[5] << 16) |
              (f.payload[6] << 24)) >>>
            0,
        };
        const w = this.updateWaiters.get(op);
        if (w) {
          this.updateWaiters.delete(op);
          w(resp);
        } else {
          this.updateBacklog.push(resp);
          // Drop the oldest only once past the cap; the newest is the one that explains a failure.
          if (this.updateBacklog.length > UPDATE_BACKLOG_MAX) this.updateBacklog.shift();
        }
      }
      return;
    }
    if (f.ty === FrameType.TransferResp) {
      // A chunk naming another endpoint is a stale reply on a reused SEQ.
      const w = this.transferWaiters.get(f.seq);
      const chunk = parseTransferChunk(f.payload);
      if (!w || !chunk || chunk.ep !== w.ep) return;
      w.chunks.push(chunk);
      if (!chunk.last) return;
      clearTimeout(w.timer);
      this.transferWaiters.delete(f.seq);
      const result = assembleTransfer(w.chunks);
      if (result) w.resolve(result);
      else w.reject(new TransferReplyLostError());
      return;
    }
    if (f.ty === FrameType.Log) {
      this.events.onLog?.(parseLog(f.payload));
      return;
    }
    if (f.ty === FrameType.MotionEvent) {
      const motion = parseMotionEvent(f.payload);
      if (motion) this.events.onEvent?.({ kind: 'motion', motion }, f.seq);
      return;
    }
    if (f.ty === FrameType.UsageEvent) {
      const snapshot = parseUsageEvent(f.payload);
      if (snapshot) this.events.onEvent?.({ kind: 'usages', snapshot }, f.seq);
      return;
    }
    if (f.ty === FrameType.PadEvent) {
      const pad = parsePadEvent(f.payload);
      if (pad) this.events.onEvent?.({ kind: 'pad', pad }, f.seq);
      return;
    }
    if (f.ty === FrameType.TrafficEvent) {
      const traffic = parseTrafficEvent(f.payload);
      if (traffic) this.events.onEvent?.({ kind: 'traffic', traffic }, f.seq);
    }
  }

  async queryFirmware(timeoutMs?: number): Promise<FirmwareInfo> {
    const resp = parseResp(await this.query(Q_FIRMWARE, timeoutMs));
    if (resp?.kind !== 'firmware') throw new NoReplyError('the firmware query');
    return resp.firmware;
  }

  /** Block until neither chip is on probation; a chip that has not confirmed its image refuses an update. */
  async waitFirmwareConfirmed(timeoutMs = CONFIRM_TIMEOUT_MS): Promise<FirmwareInfo> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const info = await this.queryFirmware();
      if (!anyPending(info)) return info;
      if (Date.now() >= deadline) throw new UpdateError(OTA_OP_BEGIN, 0x1b, 0);
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  /** Inert in the spare slot until `activateFirmware`; a power cut keeps the running image. */
  async stageFirmware(
    target: number,
    image: Uint8Array,
    onProgress?: (sent: number, total: number) => void,
  ): Promise<void> {
    if (image.length === 0) throw new Error('image is empty');
    await this.waitFirmwareConfirmed();

    this.updateBacklog.length = 0;   // nothing queued answers the session about to start
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', image as BufferSource));
    const begin = new Uint8Array(4 + digest.length);
    new DataView(begin.buffer).setUint32(0, image.length, true);
    begin.set(digest, 4);
    let ready = await this.updateOp(OTA_OP_BEGIN, target, begin, UPDATE_OP_TIMEOUT_MS);
    // Only one client holds the port, so a session already open on this target was left by a client that
    // went away mid-transfer (a pulled cable). The box would hold it for its 10 s idle timer, so drop it.
    if (ready.status === UPD_BUSY) {
      await this.abortUpdate(target).catch(() => undefined);
      ready = await this.updateOp(OTA_OP_BEGIN, target, begin, UPDATE_OP_TIMEOUT_MS);
    }
    if (ready.status !== UPD_READY) throw new UpdateError(OTA_OP_BEGIN, ready.status, ready.arg);

    const credit = ready.arg || OTA_CREDIT;
    let seq = 0;
    let sent = 0;
    let unacked = 0;
    while (sent < image.length) {
      const end = Math.min(sent + OTA_CHUNK, image.length);
      const frame = new Uint8Array(4 + (end - sent));
      frame[0] = OTA_OP_DATA;
      frame[1] = target;
      frame[2] = seq & 0xff;
      frame[3] = (seq >> 8) & 0xff;
      frame.set(image.subarray(sent, end), 4);
      await this.send(encode(FrameType.Update, this.nextSeq(), frame));
      seq = (seq + 1) & 0xffff;
      sent = end;
      unacked++;
      if (unacked < credit && sent < image.length) continue;
      // No pre-arm: an early acknowledgement waits in the backlog, and arming early leaks a rejection.
      const ack = await this.awaitUpdate(OTA_OP_DATA, UPDATE_OP_TIMEOUT_MS);
      if (ack.status !== UPD_OK && ack.status !== UPD_ACK) {
        throw new UpdateError(OTA_OP_DATA, ack.status, ack.arg);
      }
      // The chunk the box expects next; a mismatch would put bytes at the wrong offset.
      if (ack.arg !== seq) throw new UpdateError(OTA_OP_DATA, 0x13, ack.arg);
      unacked = 0;
      onProgress?.(sent, image.length);
    }

    const staged = await this.updateOp(OTA_OP_END, target, new Uint8Array(0), UPDATE_OP_TIMEOUT_MS);
    if (staged.status !== UPD_STAGED) throw new UpdateError(OTA_OP_END, staged.status, staged.arg);
  }

  /** Drop whatever is staged or in flight for one target; the clone comes back without a reboot. */
  async abortUpdate(target: number, timeoutMs = UPDATE_OP_TIMEOUT_MS): Promise<void> {
    this.updateBacklog.length = 0;
    const r = await this.updateOp(OTA_OP_ABORT, target, new Uint8Array(0), timeoutMs);
    if (r.status !== UPD_OK) throw new UpdateError(OTA_OP_ABORT, r.status, r.arg);
  }

  /** Commit every staged image and reboot into it. The host chip goes first and has to come back. */
  async activateFirmware(): Promise<void> {
    const r = await this.updateOp(
      OTA_OP_ACTIVATE,
      OTA_TGT_DEVICE,
      new Uint8Array(0),
      ACTIVATE_TIMEOUT_MS,
    );
    if (r.status !== UPD_OK) throw new UpdateError(OTA_OP_ACTIVATE, r.status, r.arg);
  }

  private async updateOp(
    op: number,
    target: number,
    body: Uint8Array,
    timeoutMs: number,
  ): Promise<UpdateResp> {
    // Anything already queued for this op answers an earlier command and would read as a fresh success.
    this.updateBacklog = this.updateBacklog.filter((r) => r.op !== op);
    const frame = new Uint8Array(2 + body.length);
    frame[0] = op;
    frame[1] = target;
    frame.set(body, 2);
    const wait = this.awaitUpdate(op, timeoutMs);
    try {
      await this.send(encode(FrameType.Update, this.nextSeq(), frame));
    } catch (e) {
      // Nothing will answer a frame that was never sent: end the wait now, or it times out unheard.
      wait.catch(() => undefined);
      this.updateWaiters.get(op)?.(null, e as Error);
      throw e;
    }
    return wait;
  }

  private awaitUpdate(op: number, timeoutMs: number): Promise<UpdateResp> {
    const queued = this.updateBacklog.findIndex((r) => r.op === op);
    if (queued >= 0) return Promise.resolve(this.updateBacklog.splice(queued, 1)[0]);
    return new Promise<UpdateResp>((resolve, reject) => {
      // By identity: an orphaned waiter's timer must not evict the live one that replaced it.
      const self = (r: UpdateResp | null, cause?: Error) => {
        clearTimeout(timer);
        if (this.updateWaiters.get(op) === self) this.updateWaiters.delete(op);
        if (r) resolve(r);
        else reject(cause ?? new Error(`update op ${op} was superseded`));
      };
      const timer = setTimeout(() => {
        if (this.updateWaiters.get(op) === self) this.updateWaiters.delete(op);
        reject(new QueryTimeoutError());
      }, timeoutMs);
      const prev = this.updateWaiters.get(op);
      if (prev) prev(null);   // displaced, not silently dropped
      this.updateWaiters.set(op, self);
    });
  }

  private failAll(err: Error): void {
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(err);
    }
    this.pending.clear();
    for (const w of this.transferWaiters.values()) {
      clearTimeout(w.timer);
      w.reject(err);
    }
    this.transferWaiters.clear();
    // Fail every update waiter now, or an in-flight op sits out its 20-60 s timeout after the port is gone.
    for (const w of this.updateWaiters.values()) w(null, err);   // the real cause, not a supersession
    this.updateWaiters.clear();
    this.updateBacklog.length = 0;
  }
}

export const bauds = (first?: number): number[] =>
  first === undefined ? [...CTRL_BAUDS] : [first, ...CTRL_BAUDS.filter((b) => b !== first)];

// Tries each control rate; only silence moves on, since a wrong protocol or a port that won't open
// says nothing about the rate.
export async function attachLink(
  port: SerialPort,
  make: (port: SerialPort) => SerialLink,
  order: readonly number[] = CTRL_BAUDS,
): Promise<{ link: SerialLink; version: Version; baud: number }> {
  let silent: unknown;
  for (const baud of order) {
    const link = make(port);
    try {
      await link.open(baud);
      return { link, version: await link.handshake(), baud };
    } catch (e) {
      await link.close().catch(() => undefined);
      if (!(e instanceof NoReplyError)) throw e;
      silent = e;
    }
  }
  throw silent;
}
