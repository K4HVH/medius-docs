import { describe, expect, it, vi } from 'vitest';
import file from '../fixtures/pad_v12.json';
import {
  type ClipEntry,
  type ClipTrigger,
  type Output,
  type OutputValue,
  type PadValue,
  type Resp,
  CLIP_TRIG_F_CONSUME,
  CLIP_TRIG_F_PRESENT,
  CLIP_TRIG_F_RUN,
  FrameType,
  PROTO_VER,
  PadKind,
  catchPayload,
  clipAppendPayload,
  clipSetPayload,
  clipTriggerPayload,
  frameTypeFromU8,
  injectPayload,
  lockClassFromU8,
  lockPayload,
  macHex,
  outputKind,
  outputPayload,
  padButtonName,
  padIds,
  padMovePayload,
  parsePadEvent,
  parseResp,
  parseUsageEvent,
  transformFault,
  transformPayload,
} from '../../src/dashboard/protocol';
import { SerialLink } from '../../src/dashboard/serial';

// The sample messages the firmware, the crate and this page are all held to.
interface Vector {
  name: string;
  direction: string;
  opcode: number;
  payload: string;
  fields: any;
}
const { vectors, refused, protocol } = file as unknown as {
  protocol: number;
  vectors: Vector[];
  refused: { name: string; opcode: number; payload: string; reason: string }[];
};

const toHex = (b: Uint8Array | null) => b && Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

const output = (f: Vector['fields']): Output => {
  const kind = outputKind(f.class, f.id);
  return { cls: f.class, id: f.id, value: f.action === 1 ? ({ kind, ...f, on: f.on === 1 } as OutputValue) : null };
};
const trigger = (f: Vector['fields']): ClipTrigger => ({
  cls: f.class, id: f.id, edge: f.edge, action: f.action, level: f.level,
  consume: (f.flags & CLIP_TRIG_F_CONSUME) !== 0, oncePerRun: (f.flags & CLIP_TRIG_F_RUN) !== 0,
});

const clipEntry = (e: Vector['fields']): ClipEntry =>
  e.gap !== undefined
    ? { kind: 'gap', ticks: e.gap }
    : {
        kind: 'tick',
        ...(e.dx !== undefined ? { xy: { dx: e.dx, dy: e.dy } } : {}),
        ...(e.wheel !== undefined ? { wheel: e.wheel } : {}),
        ...(e.edges ? { edges: e.edges.map((d: Vector['fields']) => ({ cls: d.class, id: d.id, action: d.action })) } : {}),
        ...(e.moves ? { moves: e.moves } : {}),
        ...(e.outputs ? { outputs: e.outputs.map(output) } : {}),
      };

// The payload this page builds for a sample's fields.
const build = (v: Vector): Uint8Array | null => {
  const f = v.fields;
  switch (v.opcode) {
    case FrameType.Inject:
      return injectPayload(f.class, f.id, f.action);
    case FrameType.Move:
      return padMovePayload(f, f.flags);
    case FrameType.Output:
      return outputPayload(output(f));
    case FrameType.Lock:
      return lockPayload(f.class, f.id, f.direction, f.scale);
    case FrameType.Catch:
      return catchPayload(f.class, f.id, f.dir, f.state, f.snaplen);
    case FrameType.Transform:
      return transformPayload(f, f.state);
    case FrameType.ClipAppend:
      return clipAppendPayload(f.entries.map(clipEntry));
    case FrameType.ClipSet:
      return clipSetPayload(f.id, f.value);
    case FrameType.ClipTrigger:
      return clipTriggerPayload(trigger(f), (f.flags & CLIP_TRIG_F_PRESENT) !== 0);
    default:
      throw new Error(`no builder for opcode ${v.opcode}`);
  }
};

const padValueFields = (v: PadValue) => {
  switch (v.kind) {
    case 'axes':
      return { lx: v.lx, ly: v.ly, rx: v.rx, ry: v.ry, lt: v.lt, rt: v.rt };
    case 'motion':
      return {
        gyro_x: v.gyro[0], gyro_y: v.gyro[1], gyro_z: v.gyro[2],
        accel_x: v.accel[0], accel_y: v.accel[1], accel_z: v.accel[2],
      };
    case 'finger':
      return { down: v.down ? 1 : 0, x: v.x, y: v.y };
    case 'motor':
      return { level: v.level, ms: v.ms };
    case 'haptic':
      return { peak: v.peak };
    case 'effect':
      return { type: v.type, start: v.start, end: v.end, strength: v.strength, hz: v.hz, effect: toHex(v.effect) };
    case 'colour':
      return { r: v.r, g: v.g, b: v.b };
    case 'light':
      return { level: v.level };
  }
};

// The fields of a decoded reply this page keeps, under the samples' names.
const respFields = (r: Resp | null): object => {
  switch (r?.kind) {
    case 'version': {
      const v = r.version;
      return { what: 0, proto_ver: v.protoVer, fw_major: v.fwMajor, fw_minor: v.fwMinor, fw_patch: v.fwPatch, mac: macHex(v), name: v.name };
    }
    case 'deviceInfo': {
      const d = r.deviceInfo;
      return {
        what: 2, vid: d.vid, pid: d.pid, bcd_device: d.bcdDevice, bcd_usb: d.bcdUsb,
        flags: (d.hasSerial ? 1 : 0) | (d.hasBos ? 2 : 0), primary_kind: d.kind, product: d.product,
      };
    }
    case 'caps': {
      const { mouse: m, keyboard: k, pad: p } = r.caps;
      return {
        what: 3, n_buttons: m.nButtons,
        axis_flags: (m.hasX ? 1 : 0) | (m.hasY ? 2 : 0) | (m.hasWheel ? 4 : 0) | (m.hasReportId ? 8 : 0) | (m.hasPan ? 16 : 0),
        n_hid: m.nHid, n_keys: k.nKeys,
        kbd_flags: (k.nkro ? 1 : 0) | (k.hasConsumer ? 2 : 0) | (k.hasSystem ? 4 : 0) | (k.hasReportId ? 8 : 0),
        change_driven: (r.caps.mouseChangeDriven ? 1 : 0) | (r.caps.kbdChangeDriven ? 2 : 0),
        pad_kind: p.kind, pad_buttons: `0x${p.buttons.toString(16).padStart(16, '0')}`,
        pad_axes: p.axes, pad_motion: p.motion, pad_touch: p.touch, pad_out: p.out,
        key_lights: `0x${r.caps.keyLights.toString(16).padStart(16, '0')}`,
      };
    }
    case 'stats': {
      const s = r.stats;
      return {
        what: 5, inject_emits: s.injectEmits, tx_drops: s.txDrops, tx_merges: s.txMerges, tx_maxdepth: s.txMaxdepth,
        tx_wedges: s.txWedges, wakeups: s.wakeups, reset_count: s.resetCount, config_count: s.configCount,
        link_rx_drops: s.linkRxDrops, host_rx_drops: s.hostRxDrops, relay_drops: s.relayDrops, session: s.session,
        host_restarts: s.hostRestarts, audio_in_drops: s.audioInDrops, audio_out_drops: s.audioOutDrops,
      };
    }
    case 'locks':
      return {
        what: 6, n: r.locks.entries.length,
        entries: r.locks.entries.map((e) => ({ class: e.cls, id: e.id, direction: e.direction, scale: e.scale })),
      };
    case 'catch': {
      const c = r.catch;
      return {
        what: 7, flags: c.tableFull ? 1 : 0, dropped: c.dropped, clk_offset_us: c.clock.offsetUs, clk_rate_ppb: c.clock.ratePpb,
        clk_delay_us: c.clock.delayUs, clk_age_ms: c.clock.ageMs, n: c.entries.length,
        entries: c.entries.map((e) => ({ class: e.cls, id: e.id, dir: e.dir, snaplen: e.capture, dropped: e.dropped })),
      };
    }
    case 'clip': {
      const c = r.clip;
      return {
        what: 10, state: c.state, free: c.freeBytes, total: c.totalBytes, played: c.played, ticks: c.ticks,
        underruns: c.underruns, overruns: c.overruns, seq_gaps: c.seqGaps, xfers: c.xfers, xfer_errs: c.xferErrs, gated: c.gated,
        held: c.held.map((u) => ({ class: u.cls, id: u.id })), autolock: c.autolock,
        config_flags: (c.loop ? 1 : 0) | (c.retain ? 2 : 0) | (c.finalized ? 4 : 0) | (c.ride ? 8 : 0),
        packet_triggers: c.packetTriggers,
      };
    }
    case 'clipTriggers':
      return {
        what: 17, n: r.triggers.length,
        triggers: r.triggers.map((t) => ({
          class: t.cls, id: t.id, edge: t.edge, action: t.action, flags: (t.consume ? 2 : 0) | (t.oncePerRun ? 4 : 0), level: t.level,
        })),
      };
    case 'transforms':
      return { what: 16, flags: r.transforms.tableFull ? 1 : 0, n: r.transforms.entries.length, entries: r.transforms.entries };
    default:
      throw new Error(`no fields for ${r?.kind}`);
  }
};

const HEALTH_BITS = [
  'linkUp', 'mouseAttached', 'cloneConfigured', 'injectionActive', 'rateConfident', 'lockOn', 'catchOn', 'kbdAttached',
  'rewriteOn', 'patchOn', 'transformOn', 'padAttached',
] as const;

const decode = (v: Vector): object => {
  const p = fromHex(v.payload);
  if (v.opcode === FrameType.PadEvent) {
    const e = parsePadEvent(p)!;
    const data = padValueFields(e.value);
    // The player lights' one byte is a mask in the samples.
    return { ts_us: e.tsUs, clk: e.clk, class: e.cls, id: e.id, data: 'mask' in v.fields.data ? { mask: (data as { level: number }).level } : data };
  }
  if (v.opcode === FrameType.UsageEvent) {
    const s = parseUsageEvent(p)!;
    return { ts_us: s.tsUs, clk: s.clk, cls: s.cls, dir: s.dir, held: s.usages.map((u) => ({ class: u.cls, id: u.id })) };
  }
  const r = parseResp(p);
  if (r?.kind === 'health') return { what: 1, flags: HEALTH_BITS.reduce((n, k, i) => n | (r.health[k] ? 1 << i : 0), 0) };
  return respFields(r);
};

describe('the protocol 12 samples', () => {
  it('are for the protocol this page speaks, and name only opcodes it knows', () => {
    expect(protocol).toBe(PROTO_VER);
    expect(vectors.filter((v) => frameTypeFromU8(v.opcode) === null)).toEqual([]);
  });

  // This page takes one binding off at a time, so it never sends the 6 bytes that take off both sides.
  const built = vectors.filter((v) => v.direction === 'pc_to_box' && v.name !== 'clip_trigger_left_x_removed_both_sides');
  it.each(built.map((v) => [v.name, v] as const))('builds %s', (_n, v) => {
    expect(toHex(build(v))).toBe(v.payload);
  });

  it.each(vectors.filter((v) => v.direction === 'box_to_pc').map((v) => [v.name, v] as const))('reads %s', (_n, v) => {
    expect(decode(v)).toEqual(v.fields);
  });
});

describe('frames the box refuses', () => {
  const of = (opcode: number) => refused.filter((r) => r.opcode === opcode).map((r) => ({ name: r.name, p: fromHex(r.payload) }));
  const i32 = (p: Uint8Array, at: number) => (p.length >= at + 4 ? new DataView(p.buffer).getInt32(at, true) : 0);

  it('never leave this page as an OUTPUT', () => {
    const value = (kind: OutputValue['kind'] | null, d: Uint8Array): OutputValue =>
      kind === 'effect'
        ? { kind, type: d[0], start: d[1], end: d[2], strength: d[3], hz: d[4] }
        : kind === 'key'
          ? { kind, on: d[0] === 1 }
          : { kind: 'light', level: d[0] };
    // A motor's byte cut short and a release with data can't be asked for.
    const cases = of(FrameType.Output).filter((c) => !['output_motor_one_byte', 'output_release_with_data'].includes(c.name));
    expect(cases.length).toBe(15);
    const sent = cases.filter(({ p }) => {
      const id = p[1] | (p[2] << 8);
      return outputPayload({ cls: p[0], id, value: value(outputKind(p[0], id), p.slice(4)) }) !== null;
    });
    expect(sent.map((c) => c.name)).toEqual([]);
  });

  it('are the TRANSFORMs the fault check names', () => {
    const faults = of(FrameType.Transform).map(({ name, p }) => [
      name,
      transformFault({ op: p[0], sclass: p[1], sid: p[2] | (p[3] << 8), dclass: p[4], did: p[5] | (p[6] << 8), level: i32(p, 8), amount: i32(p, 12) }),
    ]);
    expect(faults).toEqual([
      ['transform_itself', 'same'],
      ['transform_to_haptic', 'haptic'],
      ['transform_swap_haptic', 'haptic'],
      ['transform_swap_two_kinds_without_level', 'level'],
      ['transform_value_to_switch_without_level', 'level'],
      ['transform_level_0', 'level'],
      ['transform_level_unused', 'level'],
      ['transform_switch_to_value_without_amount', 'amount'],
      ['transform_amount_0', 'amount'],
      ['transform_amount_unused', 'amount'],
    ]);
    const taken = vectors.filter((v) => v.opcode === FrameType.Transform && v.fields.state === 1);
    expect(taken.length).toBe(21);
    expect(taken.filter((v) => transformFault(v.fields) !== null)).toEqual([]);
  });

  it('are the LOCKs this page never sends, and no other', async () => {
    const link = new SerialLink({} as ConstructorParameters<typeof SerialLink>[0]);
    vi.spyOn(link as unknown as { send: () => Promise<void> }, 'send').mockResolvedValue();
    const turnedAway = async (rows: { name: string; opcode: number; payload: string }[]) => {
      const names: string[] = [];
      for (const r of rows.filter((x) => x.opcode === FrameType.Lock)) {
        const d = new DataView(fromHex(r.payload).buffer);
        const target = { cls: lockClassFromU8(d.getUint8(0))!, id: d.getUint16(1, true) };
        await link.scale(target, d.getUint8(3), d.getInt16(4, true)).catch(() => names.push(r.name));
      }
      return names;
    };
    // The other two can't be asked for: the scale stops at 255, and the page offers the lights a keyboard has.
    expect(await turnedAway(refused)).toEqual([
      'lock_button_against', 'lock_button_negative_scale', 'lock_key_light_with', 'lock_key_light_negative_scale',
    ]);
    expect(await turnedAway(vectors)).toEqual([]);
  });
});

describe('pad controls', () => {
  it('lists the buttons a 64-bit mask names, past bit 31', () => {
    const r = parseResp(fromHex(vectors.find((v) => v.name === 'resp_caps_generic_32_buttons')!.payload));
    const pad = r?.kind === 'caps' ? r.caps.pad : null;
    expect(padIds(pad!, 12)).toEqual(Array.from({ length: 32 }, (_, i) => 32 + i));
    expect(padIds(pad!, 13)).toEqual([0, 1, 2, 3]);
  });

  it('names a button as the pad prints it', () => {
    const named = (k: PadKind) => [0, 1, 2, 3, 4, 5, 6, 9, 10, 15].map((id) => padButtonName(k, id));
    expect(named(PadKind.Gip)).toEqual(['A', 'B', 'X', 'Y', 'View', 'Xbox', 'Menu', 'LB', 'RB', 'Share']);
    expect(named(PadKind.XInput)).toEqual(['A', 'B', 'X', 'Y', 'Back', 'Xbox', 'Start', 'LB', 'RB', 'Misc 1']);
    expect(named(PadKind.DualSense)).toEqual(['Cross', 'Circle', 'Square', 'Triangle', 'Create', 'PS', 'Options', 'L1', 'R1', 'Mute']);
    expect(named(PadKind.Ds4)).toEqual(['Cross', 'Circle', 'Square', 'Triangle', 'Share', 'PS', 'Options', 'L1', 'R1', 'Misc 1']);
    expect(named(PadKind.SwitchPro)).toEqual(['B', 'A', 'Y', 'X', 'Minus', 'Home', 'Plus', 'L', 'R', 'Capture']);
    expect(padButtonName(PadKind.Generic, 32)).toBe('Button 1');
    expect(padButtonName(PadKind.Generic, 63)).toBe('Button 32');
  });
});
