import { describe, it, expect } from 'vitest';
import { DEVICE_KIND_KEYBOARD, DEVICE_KIND_MOUSE, DeviceKind, EmitMode, PatchSection, type DeviceInfo, type EmitPace, type ImperfectStatus, type PatchInfo, type PatchSet, type Version } from '../../src/dashboard/protocol';
import { type FixIO, type Signals, allowImperfect, exactPollingOff, logitechFix, offerFor, offerKey, puckFix } from '../../src/app/pages/dashboard/fixes';

const version = (fw: string, protoVer = 9): Version => {
  const [fwMajor, fwMinor, fwPatch] = fw.split('.').map(Number);
  return { protoVer, fwMajor, fwMinor, fwPatch, mac: [1, 2, 3, 4, 5, 6], name: 'Desk' };
};
const device = (vid: number, pid: number, kind = DEVICE_KIND_MOUSE): DeviceInfo => ({
  vid, pid, bcdDevice: 0, bcdUsb: 0x200, hasSerial: false, hasBos: false, kind, product: 'Mouse',
});
const NOTHING = device(0, 0, 0);
const imp = (over: Partial<ImperfectStatus> = {}): ImperfectStatus => ({ allowed: false, overCapacity: false, cloneImperfect: false, ...over });
const emit = (over: Partial<EmitPace> = {}): EmitPace => ({
  mode: EmitMode.Learned, fixedHz: 0, resolvedHz: 1000, forceHz: 0, advertisedHz: 1000, forceActive: false, ...over,
});
const signals = (over: Partial<Signals> = {}): Signals => ({
  version: version('3.4.5'), device: device(0x046d, 0xc547), imperfect: imp(), emit: emit(), rate: null, exactPolling: null, patches: null, ...over,
});

const patches = (over: Partial<PatchSet> = {}): PatchSet => ({ applied: false, pending: false, refused: false, tableFull: false, entries: [], ...over });
const HIDDEN: PatchInfo = { section: PatchSection.Config, cfg: 0, index: 0, offset: 23, len: 1 };

describe('offerFor', () => {
  it('offers imperfect clone for a device the box refused, though it reads no ids', () => {
    expect(offerFor(signals({ device: NOTHING, imperfect: imp({ overCapacity: true }) }))).toEqual({ kind: 'imperfect', update: false });
    expect(offerFor(signals({ device: NOTHING, imperfect: imp({ cloneImperfect: true }) }))).toEqual({ kind: 'imperfect', update: false });
  });

  it('sends a device over capacity on firmware before v3.4.4 to Update first, and only that case', () => {
    expect(offerFor(signals({ version: version('3.4.3'), device: NOTHING, imperfect: imp({ overCapacity: true }) }))).toEqual({ kind: 'imperfect', update: true });
    expect(offerFor(signals({ version: version('3.3.4', 6), device: NOTHING, imperfect: imp({ overCapacity: true }) }))).toEqual({ kind: 'imperfect', update: true });
    expect(offerFor(signals({ version: version('3.4.3'), device: NOTHING, imperfect: imp({ cloneImperfect: true }) }))).toEqual({ kind: 'imperfect', update: false });
  });

  it('offers nothing once imperfect clone is allowed', () => {
    expect(offerFor(signals({ device: NOTHING, imperfect: imp({ allowed: true, overCapacity: true }) }))).toBeNull();
  });

  it('offers the Logitech fix for a Logitech mouse declaring 125 Hz or slower, and not forced', () => {
    expect(offerFor(signals({ emit: emit({ advertisedHz: 125 }) }))).toEqual({ kind: 'logitech', hz: 125 });
    expect(offerFor(signals({ emit: emit({ advertisedHz: 100 }) }))).toEqual({ kind: 'logitech', hz: 100 });
    // A force stood but never applied, imperfect clone being off: the fix still has work to do.
    expect(offerFor(signals({ emit: emit({ advertisedHz: 125, forceHz: 1000 }) }))).toEqual({ kind: 'logitech', hz: 125 });
  });

  it('offers no Logitech fix for a keyboard, a fast mouse, one already forced, or one not cloned', () => {
    expect(offerFor(signals({ device: device(0x046d, 0xc33f, DEVICE_KIND_KEYBOARD), emit: emit({ advertisedHz: 125 }) }))).toBeNull();
    expect(offerFor(signals({ emit: emit({ advertisedHz: 1000 }) }))).toBeNull();
    expect(offerFor(signals({ emit: emit({ advertisedHz: 1000, forceHz: 1000, forceActive: true }) }))).toBeNull();
    expect(offerFor(signals({ emit: emit({ advertisedHz: 0 }) }))).toBeNull();
    expect(offerFor(signals({ device: device(0x1234, 0x0001), emit: emit({ advertisedHz: 125 }) }))).toBeNull();
  });

  it('notes a Razer mouse measured at 125 Hz, and only once the box is sure of the rate', () => {
    const razer = device(0x1532, 0x00c1);
    expect(offerFor(signals({ device: razer, rate: { nativePeriodUs: 8000, pollPeriodUs: 1000, confident: true, changeDriven: false } }))).toEqual({ kind: 'razer' });
    expect(offerFor(signals({ device: razer, rate: { nativePeriodUs: 8000, pollPeriodUs: 1000, confident: false, changeDriven: false } }))).toBeNull();
    expect(offerFor(signals({ device: razer, rate: { nativePeriodUs: 1000, pollPeriodUs: 1000, confident: true, changeDriven: false } }))).toBeNull();
    expect(offerFor(signals({ device: device(0x1532, 0x0266, DEVICE_KIND_KEYBOARD), rate: { nativePeriodUs: 8000, pollPeriodUs: 1000, confident: true, changeDriven: false } }))).toBeNull();
  });

  it('offers to turn Exact polling off for the mouse that sends clicks late, while it is on', () => {
    const late = device(0x1532, 0x00e6);
    expect(offerFor(signals({ device: late, exactPolling: true }))).toEqual({ kind: 'exactPolling' });
    expect(offerKey(signals({ device: late, exactPolling: true }))).toBe('1532:00e6');
    expect(offerFor(signals({ device: late, exactPolling: false }))).toBeNull();
    // A box that predates the option reads nothing.
    expect(offerFor(signals({ device: late, exactPolling: null }))).toBeNull();
  });

  it('offers it by the vendor and product ids together, and only for a mouse', () => {
    expect(offerFor(signals({ device: device(0x1532, 0x00c1), exactPolling: true }))).toBeNull();
    expect(offerFor(signals({ device: device(0x046d, 0x00e6), exactPolling: true }))).toBeNull();
    expect(offerFor(signals({ device: device(0x1532, 0x00e6, DEVICE_KIND_KEYBOARD), exactPolling: true }))).toBeNull();
  });

  it('puts the Exact polling offer ahead of the 125 Hz note for the same mouse, and the note after it is off', () => {
    const late = device(0x1532, 0x00e6);
    const rate = { nativePeriodUs: 8000, pollPeriodUs: 1000, confident: true, changeDriven: false };
    expect(offerFor(signals({ device: late, rate, exactPolling: true }))).toEqual({ kind: 'exactPolling' });
    expect(offerFor(signals({ device: late, rate, exactPolling: false }))).toEqual({ kind: 'razer' });
  });

  it('offers the puck its patch once it is cloned, until the clone serves the patch', () => {
    const puck = (over: Partial<Signals>) => offerFor(signals({ device: device(0x28de, 0x1304, DeviceKind.Pad), imperfect: imp({ allowed: true }), ...over }));
    expect(puck({ patches: patches() })).toEqual({ kind: 'puck' });
    expect(puck({ patches: patches({ pending: true, entries: [HIDDEN] }) })).toEqual({ kind: 'puck' });
    expect(puck({ patches: patches({ refused: true, entries: [HIDDEN] }) })).toEqual({ kind: 'puck' });
    expect(puck({ patches: patches({ applied: true, entries: [{ ...HIDDEN, section: PatchSection.String }] }) })).toEqual({ kind: 'puck' });
    expect(puck({ patches: patches({ applied: true, entries: [HIDDEN] }) })).toBeNull();
    expect(puck({ patches: null })).toBeNull();
    expect(puck({ patches: patches(), device: device(0x28de, 0x1302, DeviceKind.Pad) })).toBeNull();
  });

  it('offers nothing it cannot read yet, and nothing for a box with no device', () => {
    expect(offerFor(signals({ imperfect: null, emit: null }))).toBeNull();
    expect(offerFor(signals({ device: NOTHING, emit: emit({ advertisedHz: 0 }) }))).toBeNull();
    expect(offerFor(signals({ version: null }))).toBeNull();
  });

  it('keys an offer by its device, and a device the box reads no ids for as one', () => {
    expect(offerKey(signals())).toBe('046d:c547');
    expect(offerKey(signals({ device: NOTHING }))).toBe('unread');
  });
});

// A box that answers as the flow's reads and writes go: a script of what each read returns, in turn.
function box(script: { emit?: (EmitPace | null)[]; imperfect?: (ImperfectStatus | null)[]; exact?: (boolean | null)[]; patches?: (PatchSet | null)[]; configuration?: (Uint8Array | null)[]; pending?: number }) {
  let t = 0;
  let pending = script.pending ?? 0;
  const at = { emit: 0, imperfect: 0, exact: 0, patches: 0, configuration: 0 };
  const next = (k: keyof typeof at) => {
    const list = (script[k] ?? [null]) as unknown[];
    const v = list[Math.min(at[k], list.length - 1)];
    at[k]++;
    return v;
  };
  const writes: string[] = [];
  const io: FixIO = {
    now: () => t,
    sleep: async (ms) => {
      t += ms;
    },
    confirmed: async () => (pending-- > 0 ? false : true),
    emit: async () => next('emit') as EmitPace | null,
    imperfect: async () => next('imperfect') as ImperfectStatus | null,
    exactPolling: async () => next('exact') as boolean | null,
    patches: async () => next('patches') as PatchSet | null,
    configuration: async () => next('configuration') as Uint8Array | null,
    setEmit: async (mode, rate, force) => {
      writes.push(`emit ${mode} ${rate} ${force}`);
    },
    allowImperfect: async () => {
      writes.push('allow');
    },
    setExactPolling: async (on) => {
      writes.push(`exact ${on}`);
    },
    patchConfiguration: async (offset, value) => {
      writes.push(`patch ${offset} ${value}`);
    },
  };
  return { io, writes, elapsed: () => t };
}

const FIXED = (over: Partial<EmitPace> = {}) => emit({ mode: EmitMode.Fixed, fixedHz: 1000, forceHz: 1000, ...over });

describe('logitechFix', () => {
  it('sets the rate and imperfect clone, rides out the restart, and ends at 1000 Hz', async () => {
    const b = box({
      emit: [emit({ advertisedHz: 125 }), FIXED({ advertisedHz: 125 }), null, null, null, FIXED({ advertisedHz: 1000, forceActive: true })],
      imperfect: [imp(), imp({ allowed: true })],
    });
    expect(await logitechFix(b.io)).toEqual({ kind: 'fast' });
    expect(b.writes).toEqual(['emit 2 1000 1000', 'allow']);
  });

  it('takes the force off again for a device that goes slower forced than as it was', async () => {
    const b = box({
      emit: [emit({ advertisedHz: 125 }), FIXED({ advertisedHz: 125 }), FIXED({ advertisedHz: 62, forceActive: true }), FIXED({ forceHz: 0, advertisedHz: 125 })],
      imperfect: [imp(), imp({ allowed: true })],
    });
    expect(await logitechFix(b.io)).toEqual({ kind: 'native', hz: 125 });
    expect(b.writes).toEqual(['emit 2 1000 1000', 'allow', 'emit 2 1000 0']);
  });

  it('says what a forced device runs at when its speed caps it below 1000 Hz', async () => {
    const b = box({ emit: [emit({ advertisedHz: 125 }), FIXED({ advertisedHz: 500, forceActive: true })], imperfect: [imp({ allowed: true })] });
    expect(await logitechFix(b.io)).toEqual({ kind: 'capped', hz: 500 });
  });

  it('asks for a replug when the box keeps the old rate, and when the mouse never comes back', async () => {
    const stuck = box({ emit: [emit({ advertisedHz: 125 }), FIXED({ advertisedHz: 125 })], imperfect: [imp({ allowed: true })] });
    expect(await logitechFix(stuck.io)).toEqual({ kind: 'replug', hz: 125 });
    const gone = box({ emit: [emit({ advertisedHz: 125 }), FIXED({ advertisedHz: 125 }), FIXED({ advertisedHz: 0 })], imperfect: [imp({ allowed: true })] });
    expect(await logitechFix(gone.io)).toEqual({ kind: 'gone' });
  });

  it('changes nothing while the box is still checking a new firmware', async () => {
    const b = box({ emit: [emit({ advertisedHz: 125 })], imperfect: [imp()], pending: 1000 });
    expect(await logitechFix(b.io)).toEqual({ kind: 'checking' });
    expect(b.writes).toEqual([]);
  });

  it('waits out a short check, then applies', async () => {
    const b = box({ emit: [emit({ advertisedHz: 125 }), FIXED({ advertisedHz: 1000, forceActive: true })], imperfect: [imp(), imp({ allowed: true })], pending: 3 });
    expect(await logitechFix(b.io)).toEqual({ kind: 'fast' });
  });

  it('gives up with the box refusing after four tries', async () => {
    const b = box({ emit: [emit({ advertisedHz: 125 })], imperfect: [imp()] });
    expect(await logitechFix(b.io)).toEqual({ kind: 'refused' });
    expect(b.writes).toEqual(['emit 2 1000 1000', 'emit 2 1000 1000', 'emit 2 1000 1000', 'emit 2 1000 1000']);
  });

  it('writes nothing already set, and only waits for the force', async () => {
    const b = box({ emit: [FIXED({ advertisedHz: 125 }), FIXED({ advertisedHz: 1000, forceActive: true })], imperfect: [imp({ allowed: true })] });
    expect(await logitechFix(b.io)).toEqual({ kind: 'fast' });
    expect(b.writes).toEqual([]);
  });

  it('is done within about a minute however the box answers', async () => {
    const b = box({ emit: [emit({ advertisedHz: 125 }), null], imperfect: [imp(), null] });
    await logitechFix(b.io);
    expect(b.elapsed()).toBeLessThanOrEqual(90_000);
  });
});

describe('a box that never answers', () => {
  it('says so, rather than that it is checking a firmware', async () => {
    const b = box({ emit: [null], imperfect: [null] });
    b.io.confirmed = async () => null;
    expect(await allowImperfect(b.io)).toEqual({ kind: 'silent' });
    expect(await logitechFix(b.io)).toEqual({ kind: 'silent' });
    expect(b.writes).toEqual([]);
  });
});

describe('allowImperfect', () => {
  it('allows it and waits for the box to clone the device again', async () => {
    const b = box({ emit: [emit()], imperfect: [imp({ overCapacity: true }), null, null, imp({ allowed: true, overCapacity: true })] });
    expect(await allowImperfect(b.io)).toEqual({ kind: 'allowed' });
    expect(b.writes).toEqual(['allow']);
  });

  it('changes nothing while the box is checking a new firmware, and says so', async () => {
    const b = box({ emit: [emit()], imperfect: [imp({ overCapacity: true })], pending: 1000 });
    expect(await allowImperfect(b.io)).toEqual({ kind: 'checking' });
    expect(b.writes).toEqual([]);
  });

  it('reports a box that never takes it', async () => {
    const b = box({ emit: [emit()], imperfect: [imp({ overCapacity: true })] });
    expect(await allowImperfect(b.io)).toEqual({ kind: 'refused' });
  });
});

describe('exactPollingOff', () => {
  it('turns it off and waits until the box reads off', async () => {
    const b = box({ emit: [emit()], imperfect: [imp()], exact: [true, true, false] });
    expect(await exactPollingOff(b.io)).toEqual({ kind: 'exactOff' });
    expect(b.writes).toEqual(['exact false']);
  });

  it('writes nothing when the box already has it off', async () => {
    const b = box({ emit: [emit()], imperfect: [imp()], exact: [false] });
    expect(await exactPollingOff(b.io)).toEqual({ kind: 'exactOff' });
    expect(b.writes).toEqual([]);
  });

  it('applies while the box is still checking a new firmware, since it restarts nothing', async () => {
    const b = box({ emit: [emit()], imperfect: [imp()], exact: [true, false], pending: 1000 });
    expect(await exactPollingOff(b.io)).toEqual({ kind: 'exactOff' });
    expect(b.writes).toEqual(['exact false']);
  });

  it('gives up with the box refusing after four tries', async () => {
    const b = box({ emit: [emit()], imperfect: [imp()], exact: [true] });
    expect(await exactPollingOff(b.io)).toEqual({ kind: 'refused' });
    expect(b.writes).toEqual(['exact false', 'exact false', 'exact false', 'exact false']);
  });

  it('says the box is not answering when it gives no reading, and writes nothing', async () => {
    const b = box({ emit: [emit()], imperfect: [imp()], exact: [null] });
    expect(await exactPollingOff(b.io)).toEqual({ kind: 'silent' });
    expect(b.writes).toEqual([]);
  });
});

describe('puckFix', () => {
  const HID = 3;
  const CDC = 0x0a;
  const configuration = (...interfaces: [cls: number, endpoint: number][]) => {
    const body = interfaces.flatMap(([cls, ep], n) => [9, 4, n, 0, 1, cls, 0, 0, 0, 7, 5, ep, 3, 64, 0, 4]);
    return new Uint8Array([9, 2, 9 + body.length, 0, interfaces.length, 1, 0, 0x80, 50, ...body]);
  };
  const served = (offset: number) => patches({ applied: true, entries: [{ ...HIDDEN, offset }] });

  it("hides the HID interface on endpoint 7, found in the puck's descriptor, and waits for the clone to serve it", async () => {
    const b = box({ configuration: [null, configuration([HID, 0x86], [HID, 0x87])], patches: [patches({ pending: true, entries: [{ ...HIDDEN, offset: 30 }] }), null, served(30)] });
    expect(await puckFix(b.io)).toEqual({ kind: 'patched' });
    expect(b.writes).toEqual(['patch 30 255']);
  });

  it('writes nothing when every HID interface sends on an endpoint the box has', async () => {
    const b = box({ configuration: [configuration([HID, 0x86], [CDC, 0x87], [HID, 0x07])], patches: [patches()] });
    expect(await puckFix(b.io)).toEqual({ kind: 'unneeded' });
    expect(b.writes).toEqual([]);
  });

  it("says the puck didn't answer, and writes nothing, when its descriptor can't be read whole", async () => {
    for (const cfg of [null, configuration([HID, 0x87]).slice(0, 24)]) {
      const b = box({ configuration: [cfg], patches: [patches()] });
      expect(await puckFix(b.io)).toEqual({ kind: 'unread' });
      expect(b.writes).toEqual([]);
    }
  });

  it('gives up after four tries when the box refuses the patched set', async () => {
    const b = box({ configuration: [configuration([HID, 0x87])], patches: [patches({ refused: true, entries: [{ ...HIDDEN, offset: 14 }] })] });
    expect(await puckFix(b.io)).toEqual({ kind: 'refused' });
    expect(b.writes).toEqual(Array(4).fill('patch 14 255'));
  });
});
