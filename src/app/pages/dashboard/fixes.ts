import {
  DEVICE_KIND_MOUSE,
  EmitMode,
  type DeviceInfo,
  type EmitPace,
  type ImperfectStatus,
  PatchSection,
  type PatchSet,
  type Rate,
  type Version,
} from '../../../dashboard/protocol';

// A setting the connected device needs, judged from what the box reports about the device. These are the
// Devices page's Device fixes, offered where the owner already is.

export interface Signals {
  version: Version | null;
  device: DeviceInfo | null;
  imperfect: ImperfectStatus | null;
  emit: EmitPace | null;
  rate: Rate | null;
  // Null on a box that predates the option.
  exactPolling: boolean | null;
  // Read for a puck alone; null for any other device.
  patches: PatchSet | null;
}

export type Offer =
  // `update`: firmware before v3.4.4 leaves a fifth IN endpoint unanswered, so Windows resets such a clone.
  | { kind: 'imperfect'; update: boolean }
  | { kind: 'logitech'; hz: number }
  | { kind: 'exactPolling' }
  | { kind: 'puck' }
  | { kind: 'razer' };

const LOGITECH = 0x046d;
const RAZER = 0x1532;
const RAZER_LATE_CLICKS = 0x00e6;
const VALVE = 0x28de;
const PUCK = 0x1304;
const RATE_HZ = 1000;
// The highest endpoint number the box answers on.
const LAST_ENDPOINT = 6;
const CLASS_HID = 0x03;
const CLASS_VENDOR = 0xff;

const before = (v: Version, major: number, minor: number, patch: number) =>
  v.fwMajor !== major ? v.fwMajor < major : v.fwMinor !== minor ? v.fwMinor < minor : v.fwPatch < patch;

export const isPuck = (d: DeviceInfo | null): boolean => d?.vid === VALVE && d.pid === PUCK;

// One interface's class overwritten, and the clone serving it.
const classPatched = (p: PatchSet, at?: number): boolean =>
  p.applied && !p.refused && p.entries.some((e) => e.section === PatchSection.Config && e.cfg === 0 && e.len === 1 && (at === undefined || e.offset === at));

export function offerFor(s: Signals): Offer | null {
  const { version, device, imperfect, emit, rate, exactPolling, patches } = s;
  if (!version || !imperfect) return null;
  // The box reads no ids for a device it refused, so this offer rests on the box's flags.
  if (!imperfect.allowed && (imperfect.overCapacity || imperfect.cloneImperfect))
    return { kind: 'imperfect', update: imperfect.overCapacity && before(version, 3, 4, 4) };
  if (isPuck(device)) return imperfect.allowed && patches && !classPatched(patches) ? { kind: 'puck' } : null;
  if (!device || device.kind !== DEVICE_KIND_MOUSE) return null;
  if (device.vid === LOGITECH && emit && emit.advertisedHz > 0 && emit.advertisedHz <= 125 && !emit.forceActive)
    return { kind: 'logitech', hz: emit.advertisedHz };
  // This mouse sends its clicks late while the box polls in step with the PC's reads.
  if (device.vid === RAZER && device.pid === RAZER_LATE_CLICKS && exactPolling === true) return { kind: 'exactPolling' };
  // Razer's 8K mice store their rate as a divider of 8000 Hz. Set to 1000 Hz on a PC, they run at 125 Hz
  // through the box (the box polls at most once a millisecond).
  if (device.vid === RAZER && rate?.confident && rate.nativePeriodUs >= 7000 && rate.nativePeriodUs <= 9000) return { kind: 'razer' };
  return null;
}

// The key Dismiss files an offer under: the device's VID:PID, or 'unread' when the box reads no ids.
export function offerKey(s: Signals): string {
  const d = s.device;
  const hex = (n: number) => n.toString(16).padStart(4, '0');
  return d && (d.vid || d.pid) ? `${hex(d.vid)}:${hex(d.pid)}` : 'unread';
}

// The box's side of a fix. A read returns null when the box doesn't reply (it restarts while a setting
// takes effect); a write gets no reply.
export interface FixIO {
  now(): number;
  sleep(ms: number): Promise<void>;
  // True when neither chip is on probation (a restart during probation rolls new firmware back); null
  // when the box doesn't answer.
  confirmed(): Promise<boolean | null>;
  emit(): Promise<EmitPace | null>;
  imperfect(): Promise<ImperfectStatus | null>;
  exactPolling(): Promise<boolean | null>;
  patches(): Promise<PatchSet | null>;
  // The real device's first configuration descriptor, whole.
  configuration(): Promise<Uint8Array | null>;
  setEmit(mode: EmitMode, rateHz: number, forceHz: number): Promise<void>;
  allowImperfect(): Promise<void>;
  setExactPolling(on: boolean): Promise<void>;
  // Stores one byte over the first configuration and presents the clone again.
  patchConfiguration(offset: number, value: number): Promise<void>;
}

export type Outcome =
  | { kind: 'fast' }
  | { kind: 'capped'; hz: number }
  | { kind: 'native'; hz: number }
  | { kind: 'replug'; hz: number }
  | { kind: 'gone' }
  | { kind: 'allowed' }
  | { kind: 'exactOff' }
  | { kind: 'patched' }
  | { kind: 'unneeded' }
  | { kind: 'unread' }
  | { kind: 'checking' }
  | { kind: 'refused' }
  | { kind: 'silent' }
  | { kind: 'changed' };

const POLL_MS = 200;

// Reads until `ok` holds or the time runs out, and returns the last value read either way.
async function waitFor<T>(io: FixIO, read: () => Promise<T | null>, ok: (v: T) => boolean, ms: number): Promise<{ hit: T | null; last: T | null }> {
  const end = io.now() + ms;
  let last: T | null = null;
  for (;;) {
    const v = await read().catch(() => null);
    if (v !== null) {
      last = v;
      if (ok(v)) return { hit: v, last };
    }
    if (io.now() >= end) return { hit: null, last };
    await io.sleep(POLL_MS);
  }
}

// Writes, then reads until the write shows; up to four tries, since a lost write gets no reply saying so.
async function setUntil<T>(io: FixIO, write: () => Promise<void>, read: () => Promise<T | null>, ok: (v: T) => boolean): Promise<boolean> {
  for (let i = 0; i < 4; i++) {
    await write().catch(() => undefined);
    await io.sleep(300);
    if ((await waitFor(io, read, ok, 4_000)).hit !== null) return true;
  }
  return false;
}

// Waits out a probation: ok, or why not (still on it, or no answer at all).
async function confirmed(io: FixIO): Promise<'ok' | 'checking' | 'silent'> {
  const end = io.now() + 60_000;
  let answered = false;
  for (;;) {
    const c = await io.confirmed().catch(() => null);
    if (c) return 'ok';
    if (c === false) answered = true;
    if (io.now() >= end) return answered ? 'checking' : 'silent';
    await io.sleep(500);
  }
}

const set = (e: EmitPace) => e.mode === EmitMode.Fixed && e.fixedHz === RATE_HZ && e.forceHz === RATE_HZ;

// The Logitech fix, as medius-fw's tools/logitech_fix does it: injection paced at a fixed 1000 Hz, the wire rate forced
// to 1000 Hz and imperfect clone on. A device that comes out slower when forced keeps its declared rate.
export async function logitechFix(io: FixIO): Promise<Outcome> {
  const ready = await confirmed(io);
  if (ready !== 'ok') return { kind: ready };
  const first = await io.emit().catch(() => null);
  const allowed = await io.imperfect().catch(() => null);
  if (!first || !allowed) return { kind: 'silent' };
  const native = first.advertisedHz;
  if (!set(first) && !(await setUntil(io, () => io.setEmit(EmitMode.Fixed, RATE_HZ, RATE_HZ), io.emit, set)))
    return { kind: 'refused' };
  if (!allowed.allowed && !(await setUntil(io, io.allowImperfect, io.imperfect, (s) => s.allowed))) return { kind: 'refused' };

  // The box restarts to clone the device again at the new rate.
  const { hit, last } = await waitFor(io, io.emit, (e) => e.forceActive && e.advertisedHz > 0, 20_000);
  if (hit) {
    if (native > 0 && hit.advertisedHz < native) {
      const off = await setUntil(io, () => io.setEmit(EmitMode.Fixed, RATE_HZ, 0), io.emit, (e) => e.forceHz === 0);
      return off ? { kind: 'native', hz: native } : { kind: 'refused' };
    }
    return hit.advertisedHz === RATE_HZ ? { kind: 'fast' } : { kind: 'capped', hz: hit.advertisedHz };
  }
  return last && last.advertisedHz > 0 ? { kind: 'replug', hz: last.advertisedHz } : { kind: 'gone' };
}

export async function allowImperfect(io: FixIO): Promise<Outcome> {
  const ready = await confirmed(io);
  if (ready !== 'ok') return { kind: ready };
  return (await setUntil(io, io.allowImperfect, io.imperfect, (s) => s.allowed)) ? { kind: 'allowed' } : { kind: 'refused' };
}

// Restarts nothing, so it needs no firmware check first.
export async function exactPollingOff(io: FixIO): Promise<Outcome> {
  const now = await io.exactPolling().catch(() => null);
  if (now === null) return { kind: 'silent' };
  if (!now) return { kind: 'exactOff' };
  return (await setUntil(io, () => io.setExactPolling(false), io.exactPolling, (on) => !on)) ? { kind: 'exactOff' } : { kind: 'refused' };
}

// The offset of the class byte of the first HID interface that sends on an endpoint past the box's, or null. The box
// never answers there, so the PC's HID driver resets the whole device.
export function silentHidClass(cfg: Uint8Array): number | null {
  let cls = 0;
  for (let i = 0; i + 2 <= cfg.length && cfg[i] >= 2; i += cfg[i]) {
    if (cfg[i + 1] === 0x04 && cfg[i] >= 9) cls = i + 5;
    else if (cfg[i + 1] === 0x05 && cfg[i] >= 7 && cls && cfg[cls] === CLASS_HID && cfg[i + 2] & 0x80 && (cfg[i + 2] & 0x0f) > LAST_ENDPOINT) return cls;
  }
  return null;
}

// Hides that interface from the PC's HID driver. Presents the clone again without restarting the box, so it needs no
// firmware check first.
export async function puckFix(io: FixIO): Promise<Outcome> {
  const { hit: cfg } = await waitFor(io, io.configuration, (c) => c.length >= 4 && c.length >= (c[2] | (c[3] << 8)), 5_000);
  if (!cfg) return { kind: 'unread' };
  const at = silentHidClass(cfg);
  if (at === null) return { kind: 'unneeded' };
  const done = (p: PatchSet) => classPatched(p, at) && !p.pending;
  return (await setUntil(io, () => io.patchConfiguration(at, CLASS_VENDOR), io.patches, done)) ? { kind: 'patched' } : { kind: 'refused' };
}
