// What a box holds for its control PC, driven by the frames the page sends: a refused frame changes nothing
// and gets no reply, a value stays until changed, and RESET, 1 s of silence and a detach let go of it all.

import {
  CATCH_ID_ANY,
  CATCH_TABLE_MAX,
  CLIP_EDGES_MAX,
  CLIP_RAW_MAX,
  CLIP_COND_ANY_CLASS,
  CLIP_COND_ANY_ID,
  CLIP_ENTRY_MAX,
  CLIP_ITEMS_MAX,
  CLIP_PKT_TRIG_MAX,
  CLIP_SET_AUTOLOCK,
  CLIP_SET_LOOP,
  CLIP_SET_RETAIN,
  CLIP_SET_RIDE,
  CLIP_TRIG_F_CONSUME,
  CLIP_TRIG_F_PRESENT,
  CLIP_TRIG_F_RUN,
  CLIP_TRIG_MAX,
  FrameType,
  KEY_LIGHT,
  LOCK_ID_ALL,
  LOCK_SCALE_BLOCK,
  LOCK_SCALE_MAX,
  LOCK_SCALE_MIN,
  LOCK_SCALE_PASS,
  MOTION_ACCEL,
  MOTION_FIRST_FINGER,
  MOTION_GYRO,
  MOTION_LEFT_STICK,
  MOTION_LEFT_TRIGGER,
  MOTION_RIGHT_TRIGGER,
  MOTION_SECOND_FINGER,
  MV_F_DISCARD,
  MV_F_FLUSH,
  OUTPUT_RELEASE,
  OUTPUT_SET,
  PAD_AXIS,
  PAD_BTN,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  TF_UNIT,
  TRANSFORM_MAX_ENTRIES,
  Action,
  type Caps,
  type CatchEntry,
  type CatchState,
  CatchClass,
  ClipOp,
  type ClipPacketTriggerEntry,
  ClipState,
  type ClipStatus,
  type ClipTrigger,
  type ClipTriggerAction,
  Direction,
  type LockEntry,
  LockClass,
  type Locks,
  PadEffect,
  PadOut,
  type Transform,
  TransformOp,
  type TransformTable,
  type Usage,
  clipTriggerKind,
  clipPacketTriggerFault,
  controlKind,
  hasKeyboard,
  isWeighed,
  padHas,
  padMotionOf,
  samePacketTrigger,
  sameTransform,
  sameTrigger,
  transformFault,
} from '../dashboard/protocol';

export const SILENCE_MS = 1000;
const RING = 65536;

const u16 = (p: Uint8Array, i: number) => p[i] | (p[i + 1] << 8);
const i16 = (p: Uint8Array, i: number) => (u16(p, i) << 16) >> 16;
const i32 = (p: Uint8Array, i: number) => u16(p, i) | (u16(p, i + 2) << 16);

const { Both, Positive, Negative, With, Against } = Direction;

const idleClip = (): ClipStatus => ({
  state: ClipState.Idle, freeBytes: RING, totalBytes: 0, played: 0, ticks: 0, underruns: 0, overruns: 0,
  seqGaps: 0, xfers: 0, xferErrs: 0, gated: 0, held: [], autolock: 0, loop: false, retain: false,
  finalized: false, ride: false, packetTriggers: [],
});

// The bytes of a controller MOVE's motion and fields, and of an OUTPUT's data; 0 and -1 for one the box doesn't take.
const moveLen = (motion: number): number => {
  if (motion < MOTION_LEFT_STICK || motion > MOTION_SECOND_FINGER) return 0;
  if (motion >= MOTION_FIRST_FINGER) return 5;
  if (motion === MOTION_GYRO || motion === MOTION_ACCEL) return 13;
  return motion < MOTION_LEFT_TRIGGER ? 9 : 5;
};
const outputLen = (cls: number, id: number): number => {
  if (cls === KEY_LIGHT) return id >= 1 && id <= 63 ? 1 : -1;
  if (cls !== PAD_OUT) return -1;
  if (id <= PadOut.MotorRightTrigger) return 2;
  if (id === PadOut.EffectLeft || id === PadOut.EffectRight) return 5;
  if (id === PadOut.LightColour) return 3;
  return id >= PadOut.LightPlayer && id <= PadOut.LightGuide ? 1 : -1;
};
const effectTaken = ([type, start, end, strength, hz]: Uint8Array): boolean => {
  if (type === PadEffect.Off) return true;
  if (type > PadEffect.Vibration || start > end || end > 9 || strength < 1 || strength > 8) return false;
  if (type === PadEffect.Weapon) return start >= 2 && start < end && end <= 8;
  return type !== PadEffect.Vibration || hz > 0;
};

export class BoxState {
  attached: boolean;
  // Counts each release of what a host set.
  session = 0;
  // The fields each controller motion was last moved to, and the bytes of each output in force.
  readonly moved = new Map<number, number[]>();
  readonly outputs = new Map<string, number[]>();
  private readonly injected = new Map<string, Usage & { action: Action }>();
  private readonly weights = new Map<string, LockEntry>();
  private catches: CatchEntry[] = [];
  private tableFull = false;
  private moves: Transform[] = [];
  private movesFull = false;
  private playing: ClipStatus;
  private bindings: ClipTrigger[];
  // Null until the first frame, so what a scenario starts with outlasts the wait for Connect.
  private heard: number | null = null;
  // An entry the box can't read is in the ring: the clip faults on reaching it.
  private unreadable = false;

  constructor(
    readonly caps: Caps,
    private readonly now: () => number = Date.now,
    init: { locks?: LockEntry[]; transforms?: Transform[]; clip?: ClipStatus; triggers?: ClipTrigger[]; catches?: CatchEntry[] } = {},
    private readonly imperfect: () => boolean = () => true,
  ) {
    this.attached = caps.pad.kind !== 0;
    this.playing = init.clip ?? idleClip();
    this.bindings = init.triggers ?? [];
    for (const e of init.locks ?? []) this.weigh(e.cls, e.id, e.direction, e.scale);
    this.moves = init.transforms ?? [];
    this.catches = init.catches ?? [];
  }

  // Any frame restarts the silence timer, a query included.
  hear(): void {
    if (this.heard !== null && this.now() - this.heard > SILENCE_MS && this.holding()) this.release();
    this.heard = this.now();
  }

  health(): { injectionActive: boolean; lockOn: boolean; catchOn: boolean; transformOn: boolean; padAttached: boolean } {
    // A finger's position puts nothing on the touchpad by itself.
    const moving = [...this.moved].some(([motion, v]) => motion < MOTION_FIRST_FINGER && v.some((x) => x !== 0));
    return {
      injectionActive: moving || this.injected.size + this.outputs.size > 0,
      lockOn: this.weights.size > 0,
      catchOn: this.catches.length > 0,
      transformOn: this.moves.length > 0,
      padAttached: this.attached,
    };
  }

  locks(): Locks {
    const controls = Map.groupBy(this.weights.values(), (e) => `${e.cls}:${e.id}`);
    const entries = [...controls.values()].flatMap((held) => {
      const both = held.length === 2 && held[0].scale === held[1].scale && held.every((e) => e.direction <= Negative);
      return both ? [{ ...held[0], direction: Both }] : held;
    });
    return { entries };
  }

  transforms(): TransformTable {
    return { tableFull: this.movesFull, entries: this.moves.map((t) => ({ ...t })) };
  }

  catchState(clock: CatchState['clock'], dropped = 0): CatchState {
    return { tableFull: this.tableFull, dropped, clock, entries: this.catches.map((e) => ({ ...e })) };
  }

  clip(): ClipStatus {
    return structuredClone(this.playing);
  }

  clipTriggers(): ClipTrigger[] {
    return this.bindings.map((t) => ({ ...t }));
  }

  // With `sides`, an entry for one direction needs one of them on that side of 0.
  watches(cls: number, id: number, sides?: number[]): boolean {
    return this.catches.some(
      (e) =>
        (e.cls === cls || e.cls === CatchClass.Any) &&
        (e.id === id || e.id === CATCH_ID_ANY) &&
        (!sides || e.dir === Both || sides.some((n) => (e.dir === Positive ? n > 0 : n < 0))),
    );
  }

  usages(): Usage[] {
    return [...this.injected.values()].map(({ cls, id }) => ({ cls, id }));
  }

  // The controller leaves its dongle: what was set on it goes, and the locks and tables stay.
  disconnectPad(): void {
    const held = this.moved.size + this.outputs.size > 0 || [...this.injected.values()].some((u) => u.cls === PAD_BTN || u.cls === PAD_TOUCH);
    this.attached = false;
    this.moved.clear();
    for (const k of this.outputs.keys()) if (k.startsWith(`${PAD_OUT}:`)) this.outputs.delete(k);
    for (const [k, u] of this.injected) if (u.cls === PAD_BTN || u.cls === PAD_TOUCH) this.injected.delete(k);
    if (held) this.session++;
  }

  apply(ty: number, p: Uint8Array): void {
    this.hear();
    switch (ty) {
      case FrameType.Reset:
        if (p.length >= 1 && (p[0] & ~1) === 0) this.release();
        return;
      case FrameType.Inject:
        return this.inject(p);
      case FrameType.Move:
        return this.move(p);
      case FrameType.Output:
        return this.output(p);
      case FrameType.Lock:
        return this.lock(p);
      case FrameType.Catch:
        return this.catch(p);
      case FrameType.Transform:
        return this.transform(p);
      case FrameType.ClipAppend:
        return this.append(p);
      case FrameType.ClipCtrl:
        return this.control(p);
      case FrameType.ClipSet:
        return this.set(p);
      case FrameType.ClipTrigger:
        return this.trigger(p);
    }
  }

  private holding(): boolean {
    const set = this.moved.size + this.outputs.size + this.injected.size + this.weights.size;
    const c = this.playing;
    const clip = c.totalBytes + c.autolock + c.packetTriggers.length > 0 || c.loop || c.retain || c.ride;
    return clip || set + this.catches.length + this.moves.length + this.bindings.length > 0;
  }

  private release(): void {
    this.moved.clear();
    this.outputs.clear();
    this.injected.clear();
    this.weights.clear();
    this.catches = [];
    this.tableFull = false;
    this.moves = [];
    this.movesFull = false;
    this.playing = { ...idleClip(), ...this.counts() };
    this.bindings = [];
    this.unreadable = false;
    this.session++;
  }

  // These count since boot, through every CLEAR and release.
  private counts() {
    const { ticks, underruns, overruns, seqGaps, xfers, xferErrs, gated } = this.playing;
    return { ticks, underruns, overruns, seqGaps, xfers, xferErrs, gated };
  }

  // Drops the loaded clip and keeps its settings.
  private flush(): void {
    const { autolock, loop, retain, ride, packetTriggers } = this.playing;
    this.unreadable = false;
    this.playing = { ...idleClip(), ...this.counts(), autolock, loop, retain, ride, packetTriggers };
  }

  private has(cls: number, id: number): boolean {
    const { mouse } = this.caps;
    if (cls === LockClass.Button) return id < mouse.nButtons;
    if (cls === LockClass.Key || cls === LockClass.Media) return hasKeyboard(this.caps);
    if (cls === LockClass.Axis) return [mouse.hasX, mouse.hasY, mouse.hasWheel, mouse.hasPan][id] ?? false;
    if (cls === KEY_LIGHT) return id < 64 && ((this.caps.keyLights >> BigInt(id)) & 1n) === 1n;
    return padHas(this.caps.pad, cls, id);
  }

  private inject(p: Uint8Array): void {
    if (p.length < 4 || p[3] > Action.ForceRelease) return;
    const [cls, id, action] = [p[0], u16(p, 1), p[3] as Action];
    const pad = cls === PAD_BTN || (cls === PAD_TOUCH && id <= 1);
    if (cls > LockClass.Media && !pad) return;
    if (!this.has(cls, id) || (pad && !this.attached)) return;
    const key = `${cls}:${id}`;
    if (action === Action.SoftRelease) this.injected.delete(key);
    else this.injected.set(key, { cls, id, action });
  }

  // A controller's motions; the cursor's pass and leave nothing.
  private move(p: Uint8Array): void {
    const n = moveLen(p[0]);
    const flags = p[n] ?? 0;
    if (!n || p.length < n + 1 || (flags & MV_F_FLUSH && flags & MV_F_DISCARD) || !this.attached) return;
    const [motion, finger] = [p[0], p[0] >= MOTION_FIRST_FINGER];
    const ranged = motion <= MOTION_RIGHT_TRIGGER;
    const values = Array.from({ length: finger ? 2 : (n - 1) / 4 }, (_, i) => {
      if (finger) return u16(p, 1 + 2 * i);
      const v = i32(p, 1 + 4 * i);
      return ranged ? Math.max(-65535, Math.min(65535, v)) : v;
    });
    const lands = [PAD_AXIS, PAD_MOTION, PAD_TOUCH].some((cls) =>
      [0, 1, 2, 3, 4, 5].some((id) => padMotionOf(cls, id)?.motion === motion && this.has(cls, id)),
    );
    if (lands) this.moved.set(motion, values);
  }

  // The bytes of the OUTPUT at `at`, or 0 for one the box refuses.
  private outputAt(p: Uint8Array, at: number): number {
    const [cls, id, action] = [p[at], u16(p, at + 1), p[at + 3]];
    const len = outputLen(cls, id);
    if (len < 0 || action > OUTPUT_SET) return 0;
    if (action === OUTPUT_RELEASE) return 4;
    const data = p.slice(at + 4, at + 4 + len);
    if (data.length < len || (len === 5 && !effectTaken(data)) || (id === PadOut.LightMute && cls === PAD_OUT && data[0] > 2)) return 0;
    return 4 + len;
  }

  private output(p: Uint8Array): void {
    const [cls, id] = [p[0], u16(p, 1)];
    if (p.length < 4 || this.outputAt(p, 0) !== p.length || !this.has(cls, id) || (cls === PAD_OUT && !this.attached)) return;
    if (p[3] === OUTPUT_SET) this.outputs.set(`${cls}:${id}`, [...p.slice(4)]);
    else this.outputs.delete(`${cls}:${id}`);
  }

  private lock(p: Uint8Array): void {
    if (p.length < 6) return;
    const [cls, id, dir, asked] = [p[0], u16(p, 1), p[3] as Direction, i16(p, 4)];
    if (dir > Against || asked < LOCK_SCALE_MIN || asked > LOCK_SCALE_MAX) return;
    const blanketKeys = cls === LockClass.Key || cls === LockClass.Media;
    const ids = id === LOCK_ID_ALL && !blanketKeys ? Array.from({ length: 64 }, (_, i) => i) : [id];
    for (const one of ids) {
      if (!this.has(cls, one)) continue;
      const weighed = isWeighed({ cls, id: one });
      const scale = weighed ? asked : asked < LOCK_SCALE_PASS ? LOCK_SCALE_BLOCK : LOCK_SCALE_PASS;
      if (weighed || (asked >= 0 && dir <= Negative)) this.weigh(cls, one, dir, scale);
    }
  }

  // Both writes the two fixed directions and passes the relative pair.
  private weigh(cls: number, id: number, direction: Direction, scale: number): void {
    if (direction === Both) {
      for (const d of [Positive, Negative]) this.weigh(cls, id, d, scale);
      for (const d of [With, Against]) this.weigh(cls, id, d, LOCK_SCALE_PASS);
      return;
    }
    const key = `${cls}:${id}:${direction}`;
    if (scale === LOCK_SCALE_PASS) this.weights.delete(key);
    else this.weights.set(key, { cls, id, direction, scale });
  }

  private catch(p: Uint8Array): void {
    if (p.length < 6) return;
    const [cls, id, dir, state, capture] = [p[0], u16(p, 1), p[3], p[4], p[5]];
    if ((cls > CatchClass.KeyLight && cls !== CatchClass.Any) || dir > Negative) return;
    if (cls === CatchClass.Any) {
      if (id !== CATCH_ID_ANY) return;
      if (state === 0 && dir === Both) {
        this.catches = [];
        this.tableFull = false;
        return;
      }
    }
    const at = this.catches.findIndex((e) => e.cls === cls && e.id === id && e.dir === dir);
    if (state === 0) {
      if (at >= 0) this.catches.splice(at, 1);
    } else if (at >= 0) this.catches[at].capture = capture;
    else if (this.catches.length >= CATCH_TABLE_MAX) this.tableFull = true;
    else this.catches.push({ cls, id, dir, capture, dropped: 0 });
  }

  private transform(p: Uint8Array): void {
    if (p.length !== 8 && p.length !== 16) return;
    const [op, sclass, sid, dclass, did] = [p[0], p[1], u16(p, 2), p[4], u16(p, 5)];
    const [level, amount] = p.length === 16 ? [i32(p, 8), i32(p, 12)] : [0, controlKind(sclass, sid) === 'switch' ? 0 : TF_UNIT];
    const t: Transform = { op, sclass, sid, dclass, did, level, amount };
    if (p[7] === 0) {
      const all = sclass === 0xff && dclass === 0xff && sid === 0xffff && did === 0xffff;
      const goes = (m: Transform) => sameTransform({ ...t, level: level || m.level }, m);
      this.moves = all ? [] : this.moves.filter((m) => !goes(m));
      this.movesFull = false;
      return;
    }
    // A key is 0x04 to 0xFF and a media usage is not 0; no transform takes a whole class.
    const named = (cls: number, id: number) => (cls === LockClass.Key ? id >= 0x04 && id <= 0xff : cls !== LockClass.Media || id > 0);
    const takes = (cls: number, id: number) => named(cls, id) && this.has(cls, id);
    if (op > TransformOp.Copy || transformFault(t) || !takes(sclass, sid) || !takes(dclass, did)) return;
    if (p.length === 8 && controlKind(sclass, sid) !== controlKind(dclass, did)) return;
    const at = this.moves.findIndex((m) => sameTransform(m, t));
    if (at >= 0) this.moves[at] = t;
    else if (this.moves.length >= TRANSFORM_MAX_ENTRIES) this.movesFull = true;
    else this.moves.push(t);
  }

  // The bytes of the entry at `at`, or 0 for one the box can't read.
  private entry(p: Uint8Array, at: number): number {
    const flags = p[at];
    if (flags === 0) return 3;
    let n = 1 + (flags & 0x01 ? 4 : 0) + (flags & 0x02 ? 2 : 0) + (flags & 0x08 ? 2 : 0);
    // Past the end of the frame a byte reads undefined, which every check below refuses.
    const count = (max: number) => {
      const left = p[at + n++];
      return left >= 1 && left <= max ? left : 0;
    };
    if (flags & 0x04) {
      const edges = count(CLIP_EDGES_MAX);
      if (!edges) return 0;
      n += 4 * edges;
    }
    if (flags & 0x10) {
      let left = count(CLIP_RAW_MAX);
      if (!left) return 0;
      while (left-- > 0) n += 4 + u16(p, at + n + 2);
    }
    if (flags & 0x20) {
      let left = count(0xff);
      if (!left) return 0;
      while (left-- > 0) n += 9 + (p[at + n + 1] & 0x80 ? 0 : u16(p, at + n + 7));
    }
    if (flags & 0x40) {
      let left = count(CLIP_ITEMS_MAX);
      if (!left) return 0;
      while (left-- > 0) {
        const len = moveLen(p[at + n]);
        if (!len) return 0;
        n += len;
      }
    }
    if (flags & 0x80) {
      let left = count(CLIP_ITEMS_MAX);
      if (!left) return 0;
      while (left-- > 0) {
        const len = this.outputAt(p, at + n);
        if (!len) return 0;
        n += len;
      }
    }
    return n;
  }

  private append(p: Uint8Array): void {
    const c = this.playing;
    if (c.state === ClipState.Faulted || c.finalized || p.length > CLIP_ENTRY_MAX) return;
    for (let at = 0; at < p.length; ) {
      const n = this.entry(p, at);
      if (n === 0 || at + n > p.length) {
        this.unreadable = true;
        break;
      }
      at += n;
    }
    c.totalBytes += p.length;
    c.freeBytes -= p.length;
  }

  private control(p: Uint8Array): void {
    const c = this.playing;
    const op = p[0];
    if (op === ClipOp.Clear) return this.flush();
    if (c.state === ClipState.Faulted) return;
    if (op === ClipOp.Finalize) c.finalized = c.retain && c.totalBytes > 0;
    const start = op === ClipOp.Start || op === ClipOp.Restart || (op === ClipOp.Toggle && c.state !== ClipState.Playing);
    if (start && c.totalBytes > 0) c.state = this.unreadable ? ClipState.Faulted : ClipState.Playing;
    if (op === ClipOp.Stop || (op === ClipOp.Toggle && !start)) {
      if (!c.retain) return this.flush();
      c.state = ClipState.Idle;
    }
    if (op === ClipOp.Pause && c.state === ClipState.Playing) c.state = ClipState.Paused;
    if (op === ClipOp.Resume && c.state === ClipState.Paused) c.state = ClipState.Playing;
  }

  private set(p: Uint8Array): void {
    if (p.length !== 3) return;
    const c = this.playing;
    const value = u16(p, 1);
    if (p[0] === CLIP_SET_AUTOLOCK) c.autolock = value;
    if (p[0] === CLIP_SET_LOOP) c.loop = value !== 0;
    if (p[0] === CLIP_SET_RETAIN && c.totalBytes === 0) c.retain = value !== 0;
    if (p[0] === CLIP_SET_RIDE) c.ride = value !== 0;
  }

  private trigger(p: Uint8Array): void {
    if (p.length < 6) return;
    const c = this.playing;
    const [cls, id, dir, action, flags] = [p[0], u16(p, 1), p[3], p[4], p[5]];
    const present = (flags & CLIP_TRIG_F_PRESENT) !== 0;
    if (cls === CLIP_COND_ANY_CLASS && id === CLIP_COND_ANY_ID && dir === Both && !present) {
      this.bindings = [];
      c.packetTriggers = [];
      return;
    }
    if (cls >= CatchClass.HidIn && cls <= CatchClass.Emit) {
      if (p.length < 8 + 2 * p[7]) return;
      const t: ClipPacketTriggerEntry = {
        cls, id, dir, action: action as ClipTriggerAction, consume: (flags & CLIP_TRIG_F_CONSUME) !== 0,
        oncePerRun: (flags & CLIP_TRIG_F_RUN) !== 0, selectorLen: p[6], match: p.slice(8, 8 + p[7]), mask: p.slice(8 + p[7], 8 + 2 * p[7]), hits: 0,
      };
      if (present && clipPacketTriggerFault(t, { imperfect: this.imperfect(), held: c.packetTriggers })) return;
      c.packetTriggers = put(c.packetTriggers, t, samePacketTrigger, present, CLIP_PKT_TRIG_MAX);
      return;
    }
    const kind = clipTriggerKind(cls, id);
    const numbered = kind === 'value' || kind === 'motion';
    if (kind === null || (p.length !== (numbered ? 10 : 6) && (present || p.length !== 6))) return;
    if (dir > Negative) return;
    // Motion and a bus event have one edge, whichever the frame names.
    const edge = kind === 'motion' || kind === 'event' ? Positive : (dir as Direction);
    const level = p.length === 10 ? i32(p, 6) : 0;
    const consume = (flags & CLIP_TRIG_F_CONSUME) !== 0;
    const oncePerRun = (flags & CLIP_TRIG_F_RUN) !== 0;
    if (!present) {
      const gone = { cls, id, edge, action: ClipOp.Start as ClipTriggerAction, consume, oncePerRun, level };
      this.bindings = this.bindings.filter((t) => !sameTrigger({ ...gone, level: level || t.level }, t));
      return;
    }
    if (action > ClipOp.Toggle || (numbered && level === 0) || (consume && kind === 'event') || (oncePerRun && kind !== 'motion')) return;
    const t = { cls, id, edge, action: action as ClipTriggerAction, consume, oncePerRun, level };
    this.bindings = put(this.bindings, t, sameTrigger, true, CLIP_TRIG_MAX);
  }
}

// Adds or overwrites `t` in place, or removes it; a new one past `max` is refused.
function put<T>(list: T[], t: T, same: (a: T, b: T) => boolean, present: boolean, max: number): T[] {
  const at = list.findIndex((x) => same(x, t));
  if (!present) return list.filter((_, i) => i !== at);
  if (at >= 0) return list.map((x, i) => (i === at ? t : x));
  return list.length < max ? [...list, t] : list;
}
