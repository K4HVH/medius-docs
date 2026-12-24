// Typed response/event decoders (box -> PC).

import {
  CAP_PAN,
  CAP_REPORT_ID,
  CAP_WHEEL,
  CAP_X,
  CAP_Y,
  CAPS_CD_KBD,
  CAPS_CD_MOUSE,
  DI_HAS_BOS,
  DI_HAS_SERIAL,
  EmitMode,
  RenderMode,
  renderModeFromU8,
  emitModeFromU8,
  OPT_BEARING,
  OPT_EMIT,
  OPT_RENDER,
  OPT_SPREAD,
  OPT_EXACT_POLL,
  OPT_IMPERFECT,
  OPT_MOVE_RIDE,
  Q_CAPS,
  Q_CATCH,
  Q_DEVICE_INFO,
  Q_HEALTH,
  LOCK_ENTRY_LEN,
  LOCKS_MAX,
  Q_LOCKS,
  Q_OPTIONS,
  Q_RATE,
  Q_STATS,
  Q_VERSION,
  RATE_CHANGE_DRIVEN,
  RATE_CONFIDENT,
  CATCH_FLAG_TABLE_FULL,
  CATCH_TABLE_MAX,
  CLIP_CFG_F_FINALIZED,
  CLIP_CFG_F_LOOP,
  CLIP_CFG_F_RETAIN,
  CLIP_CFG_F_RIDE,
  CLIP_HELD_MAX,
  CLIP_PKT_MATCH_MAX,
  CLIP_PKT_MATCH_POOL,
  CLIP_PKT_TRIG_ENTRY,
  CLIP_PKT_TRIG_MAX,
  CLIP_TRIG_F_CONSUME,
  CLIP_TRIG_F_RUN,
  CLIP_TRIG_ENTRY_LEN,
  CLIP_TRIG_MAX,
  CLK_AGE_NONE,
  EVENT_HDR,
  EVENT_TS_LEN,
  PAD_AXIS,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  Q_CLIP,
  Q_CLIP_TRIGGERS,
  Q_FIRMWARE,
  Q_REWRITE,
  Q_REWRITE_ENTRY,
  Q_PATCHES,
  Q_PATCH_ENTRY,
  Q_TRANSFORMS,
  RESP_FIRMWARE_LEN,
  RESP_CLIP_HDR,
  RESP_CLIP_TRIGGERS_HDR,
  RESP_REWRITE_HDR,
  REWRITE_ENTRY_LEN,
  REWRITE_TAB_MAX,
  REWRITE_F_FULL,
  RESP_PATCHES_HDR,
  PATCHES_ENTRY_LEN,
  PATCHES_MAX,
  PATCHES_F_APPLIED,
  PATCHES_F_PENDING,
  PATCHES_F_REFUSED,
  PATCHES_F_FULL,
  TF_F_FULL,
  TRANSFORM_MAX_ENTRIES,
  RESP_TRANSFORMS_HDR,
  TRANSFORMS_ENTRY_LEN,
  clipStateFromU8,
  rewriteActionFromU8,
  patchSectionFromU8,
  transformOpFromU8,
  XFER_LAST,
  XFER_RESP_HDR,
} from './opcode';
import { type PadValue, PadOut, padEffectFromU8, padKindFromU8 } from './pad';
import { type Transform, type TransformTable } from './transform';
import {
  type Caps,
  type CatchEntry,
  type CatchState,
  type ClipPacketTriggerEntry,
  type ClipStatus,
  type ClipTrigger,
  type ClipTriggerAction,
  type DeviceInfo,
  type Direction,
  type Health,
  type ImperfectStatus,
  type Bearing,
  BearingMode,
  bearingModeFromU8,
  type LockEntry,
  type Locks,
  type LogLine,
  type MotionEvent,
  type PadEvent,
  type Rate,
  type RewriteTable,
  type RewriteRuleInfo,
  type RewriteRule,
  type PatchSet,
  type PatchInfo,
  type PatchEntry,
  type TransferChunk,
  type TransferResult,
  type Stats,
  type TrafficEvent,
  type Usage,
  type UsageSnapshot,
  type Version,
  LogLevel,
  clockDomainFromU8,
  deviceKindFromU8,
  directionFromU8,
  healthFromFlags,
  kbdCapsFromBytes,
  lockClassFromU8,
  logLevelFromU8,
  FirmwareInfo,
  ImageState,
} from './types';

// RESP(OPTIONS, EMIT) (§4.14). resolvedHz is the rate in effect (0 = learnt, or no device yet in
// interval mode; 1000 once the renderer has a profile); forceHz 0 = off; advertisedHz is what the
// clone's input endpoints advertise (0 = no clone); forceActive: a forced interval is being served.
// mode null is a mode this build doesn't know.
export interface EmitPace {
  mode: EmitMode | null;
  fixedHz: number;
  resolvedHz: number;
  forceHz: number;
  advertisedHz: number;
  forceActive: boolean;
}

// `ready`: a profile is learned for the attached device. Nothing renders until one is.
export interface Render {
  mode: RenderMode | null;
  full: boolean;
  ready: boolean;
}

// `spanUs` is the interval the box releases across; 0 until it learns the command interval.
export interface Spread {
  percent: number;
  spanUs: number;
}

export type Resp =
  | { kind: 'render'; render: Render }
  | { kind: 'spread'; spread: Spread }
  | { kind: 'version'; version: Version }
  | { kind: 'health'; health: Health }
  | { kind: 'deviceInfo'; deviceInfo: DeviceInfo }
  | { kind: 'caps'; caps: Caps }
  | { kind: 'rate'; rate: Rate }
  | { kind: 'stats'; stats: Stats }
  | { kind: 'locks'; locks: Locks }
  | { kind: 'bearing'; bearing: Bearing }
  | { kind: 'catch'; catch: CatchState }
  | { kind: 'imperfect'; imperfect: ImperfectStatus }
  | { kind: 'movementRiding'; windowMs: number } // 0 = off
  | { kind: 'exactPolling'; on: boolean }
  | { kind: 'emitPace'; emit: EmitPace }
  | { kind: 'clip'; clip: ClipStatus }
  | { kind: 'clipTriggers'; triggers: ClipTrigger[] }
  | { kind: 'firmware'; firmware: FirmwareInfo }
  | { kind: 'rewrite'; rewrite: RewriteTable }
  | { kind: 'rewriteEntry'; index: number; rule: RewriteRule }
  | { kind: 'patches'; patches: PatchSet }
  | { kind: 'patchEntry'; index: number; patch: PatchEntry }
  | { kind: 'transforms'; transforms: TransformTable };

const u16le = (p: Uint8Array, i: number): number => p[i] | (p[i + 1] << 8);
const u32le = (p: Uint8Array, i: number): number =>
  (p[i] | (p[i + 1] << 8) | (p[i + 2] << 16) | (p[i + 3] << 24)) >>> 0;
const u64le = (p: Uint8Array, i: number): bigint => BigInt(u32le(p, i)) | (BigInt(u32le(p, i + 4)) << 32n);
const i16le = (p: Uint8Array, i: number): number => ((p[i] | (p[i + 1] << 8)) << 16) >> 16;
const i32le = (p: Uint8Array, i: number): number =>
  p[i] | (p[i + 1] << 8) | (p[i + 2] << 16) | (p[i + 3] << 24);

// RESP(CATCH) (§4.9) shape: a 19-byte scalar header, then 7 bytes per subscription entry.
const CATCH_HDR_LEN = 19;
const CATCH_ENTRY_LEN = 7;

// TRAFFIC_EVENT (§4.10): 12 fixed header bytes before the captured payload.
const TRAFFIC_HDR_LEN = 12;

// Parse a RESP payload: [what u8][data..]. All multi-byte fields little-endian (§4).
export function parseResp(payload: Uint8Array): Resp | null {
  if (payload.length < 1) return null;
  const what = payload[0];
  switch (what) {
    case Q_VERSION:
      // [0][proto][major][minor][patch][mac 6B] = 11-byte header, then the box name tail (ASCII,
      // LEN-delimited, may be empty). The name tail is additive.
      if (payload.length < 11) return null;
      return {
        kind: 'version',
        version: {
          protoVer: payload[1],
          fwMajor: payload[2],
          fwMinor: payload[3],
          fwPatch: payload[4],
          mac: Array.from(payload.subarray(5, 11)),
          name: textDecoder.decode(payload.subarray(11)),
        },
      };
    case Q_HEALTH:
      // Proto 7 widened the flags to a u16 LE, so the reply is [what][flags_lo][flags_hi].
      if (payload.length < 3) return null;
      return { kind: 'health', health: healthFromFlags(u16le(payload, 1)) };
    case Q_DEVICE_INFO: {
      // [2][vid][pid][bcd_device][bcd_usb][flags][primary_kind] = 11-byte header, then the product tail.
      if (payload.length < 11) return null;
      const flags = payload[9];
      return {
        kind: 'deviceInfo',
        deviceInfo: {
          vid: u16le(payload, 1),
          pid: u16le(payload, 3),
          bcdDevice: u16le(payload, 5),
          bcdUsb: u16le(payload, 7),
          hasSerial: (flags & DI_HAS_SERIAL) !== 0,
          hasBos: (flags & DI_HAS_BOS) !== 0,
          kind: deviceKindFromU8(payload[10]),
          product: textDecoder.decode(payload.subarray(11)),
        },
      };
    }
    case Q_CAPS: {
      // 29 bytes since protocol 12: the pad's fields and the keyboard's lights follow the seven that were there.
      if (payload.length < 29) return null;
      const axis = payload[2];
      const cd = payload[6];
      return {
        kind: 'caps',
        caps: {
          mouse: {
            nButtons: payload[1],
            hasX: (axis & CAP_X) !== 0,
            hasY: (axis & CAP_Y) !== 0,
            hasWheel: (axis & CAP_WHEEL) !== 0,
            hasPan: (axis & CAP_PAN) !== 0,
            hasReportId: (axis & CAP_REPORT_ID) !== 0,
            nHid: payload[3],
          },
          keyboard: kbdCapsFromBytes(payload[4], payload[5]),
          mouseChangeDriven: (cd & CAPS_CD_MOUSE) !== 0,
          kbdChangeDriven: (cd & CAPS_CD_KBD) !== 0,
          pad: {
            kind: padKindFromU8(payload[7]),
            buttons: u64le(payload, 8),
            axes: payload[16],
            motion: payload[17],
            touch: payload[18],
            out: u16le(payload, 19),
          },
          keyLights: u64le(payload, 21),
        },
      };
    }
    case Q_RATE: {
      if (payload.length < 6) return null;
      return {
        kind: 'rate',
        rate: {
          nativePeriodUs: u16le(payload, 1),
          pollPeriodUs: u16le(payload, 3),
          confident: (payload[5] & RATE_CONFIDENT) !== 0,
          changeDriven: (payload[5] & RATE_CHANGE_DRIVEN) !== 0,
        },
      };
    }
    case Q_STATS: {
      // 41 bytes since protocol 12: the eight narrowed counters, the three full-width drop counts at payload
      // offsets 17, 21 and 25, the wrapping session count at 29, the host chip's restarts at 31, then the audio
      // packets lost each way at 33 and 37.
      if (payload.length < 41) return null;
      return {
        kind: 'stats',
        stats: {
          injectEmits: u32le(payload, 1),
          txDrops: u16le(payload, 5),
          txMerges: u16le(payload, 7),
          txMaxdepth: payload[9],
          txWedges: payload[10],
          wakeups: u16le(payload, 11),
          resetCount: u16le(payload, 13),
          configCount: u16le(payload, 15),
          linkRxDrops: u32le(payload, 17),
          hostRxDrops: u32le(payload, 21),
          relayDrops: u32le(payload, 25),
          session: u16le(payload, 29),
          hostRestarts: u16le(payload, 31),
          audioInDrops: u32le(payload, 33),
          audioOutDrops: u32le(payload, 37),
        },
      };
    }
    case Q_LOCKS: {
      // [what][n u8] then n x [class u8][id u16 LE][dir u8][scale i16 LE], one entry per direction not
      // passing untouched. A target absent from the list is passing on every direction.
      if (payload.length < 2) return null;
      const n = payload[1];
      if (n > LOCKS_MAX) return null;
      if (payload.length < 2 + LOCK_ENTRY_LEN * n) return null;
      const entries: LockEntry[] = [];
      for (let i = 0; i < n; i++) {
        const off = 2 + LOCK_ENTRY_LEN * i;
        // Dropped, as the crate does: if kept, scaleOf would report a pass over a lock the box holds.
        const cls = lockClassFromU8(payload[off]);
        const direction = directionFromU8(payload[off + 3]);
        if (cls === null || direction === null) continue;
        entries.push({
          cls,
          id: u16le(payload, off + 1),
          direction,
          scale: i16le(payload, off + 4),
        });
      }
      return { kind: 'locks', locks: { entries } };
    }
    case Q_CATCH: {
      // [what][flags][dropped u32][clk_off_us i32][clk_rate_ppb i32][clk_delay_us u16]
      // [clk_age_ms u16][n u8] then n x [class][id u16 LE][dir][capture][dropped u16].
      if (payload.length < CATCH_HDR_LEN) return null;
      const n = payload[18];
      // The payload fits 70 entries but the table holds 32, so a larger count is malformed.
      if (n > CATCH_TABLE_MAX) return null;
      if (payload.length < CATCH_HDR_LEN + CATCH_ENTRY_LEN * n) return null;
      const ageMs = u16le(payload, 16);
      const entries: CatchEntry[] = [];
      for (let i = 0; i < n; i++) {
        const off = CATCH_HDR_LEN + CATCH_ENTRY_LEN * i;
        entries.push({
          cls: payload[off],
          id: u16le(payload, off + 1),
          dir: payload[off + 3],
          capture: payload[off + 4],
          dropped: u16le(payload, off + 5),
        });
      }
      return {
        kind: 'catch',
        catch: {
          tableFull: (payload[1] & CATCH_FLAG_TABLE_FULL) !== 0,
          dropped: u32le(payload, 2),
          clock: {
            offsetUs: i32le(payload, 6),
            ratePpb: i32le(payload, 10),
            delayUs: u16le(payload, 14),
            ageMs: ageMs === CLK_AGE_NONE ? null : ageMs,
          },
          entries,
        },
      };
    }
    case Q_FIRMWARE: {
      // [what][dev maj][min][patch][slot][state][host_present][host maj][min][patch][slot][state]
      // [slot_size u32 LE][staged bits].
      if (payload.length < RESP_FIRMWARE_LEN) return null;
      const chip = (o: number) => ({
        major: payload[o],
        minor: payload[o + 1],
        patch: payload[o + 2],
        slot: payload[o + 3],
        state: payload[o + 4] as ImageState,
      });
      return {
        kind: 'firmware',
        firmware: {
          device: chip(1),
          host: payload[6] ? chip(7) : null,
          slotSize: u32le(payload, 12),
          deviceStaged: (payload[16] & 0x01) !== 0,
          hostStaged: (payload[16] & 0x02) !== 0,
        },
      };
    }
    case Q_CLIP: {
      // [what][state][free u32][used u32][played u32][ticks u32][underruns u16][overruns u16]
      // [seq_gaps u16][xfers u16][xfer_errs u16][gated u16][n_held u8] then n_held x [class][id u16 LE],
      // then [autolock][flags], then [n_pkt] then n_pkt x [class][id u16 LE][dir][action][flags][slen][mlen][hits u16 LE][match][mask].
      // Exactly as long as its counts say: shorter is truncated, longer is an unknown layout.
      if (payload.length < RESP_CLIP_HDR) return null;
      const nHeld = payload[RESP_CLIP_HDR - 1];
      if (nHeld > CLIP_HELD_MAX) return null;
      const cfgAt = RESP_CLIP_HDR + 3 * nHeld;
      // The config section is fixed-size and always present, so stopping inside it is truncation.
      if (payload.length < cfgAt + 3) return null;
      const held: Usage[] = [];
      for (let i = 0; i < nHeld; i++) {
        const off = RESP_CLIP_HDR + 3 * i;
        held.push({ cls: payload[off], id: u16le(payload, off + 1) });
      }
      let off = cfgAt + 2;
      const nPkt = payload[off++];
      if (nPkt > CLIP_PKT_TRIG_MAX) return null;
      const packetTriggers: ClipPacketTriggerEntry[] = [];
      let pool = 0;
      for (let i = 0; i < nPkt; i++) {
        if (payload.length < off + CLIP_PKT_TRIG_ENTRY) return null;
        const mlen = payload[off + 7];
        pool += mlen;
        if (mlen > CLIP_PKT_MATCH_MAX || pool > CLIP_PKT_MATCH_POOL) return null;
        const bytesAt = off + CLIP_PKT_TRIG_ENTRY;
        const pf = payload[off + 5];
        packetTriggers.push({
          cls: payload[off],
          id: u16le(payload, off + 1),
          dir: payload[off + 3] as Direction,
          action: payload[off + 4] as ClipTriggerAction,
          consume: (pf & CLIP_TRIG_F_CONSUME) !== 0,
          oncePerRun: (pf & CLIP_TRIG_F_RUN) !== 0,
          selectorLen: payload[off + 6],
          hits: u16le(payload, off + 8),
          match: payload.slice(bytesAt, bytesAt + mlen),
          mask: payload.slice(bytesAt + mlen, bytesAt + 2 * mlen),
        });
        off = bytesAt + 2 * mlen;
      }
      if (payload.length !== off) return null;
      const flags = payload[cfgAt + 1];
      return {
        kind: 'clip',
        clip: {
          state: clipStateFromU8(payload[1]),
          freeBytes: u32le(payload, 2),
          totalBytes: u32le(payload, 6),
          played: u32le(payload, 10),
          ticks: u32le(payload, 14),
          underruns: u16le(payload, 18),
          overruns: u16le(payload, 20),
          seqGaps: u16le(payload, 22),
          xfers: u16le(payload, 24),
          xferErrs: u16le(payload, 26),
          gated: u16le(payload, 28),
          held,
          autolock: payload[cfgAt],
          loop: (flags & CLIP_CFG_F_LOOP) !== 0,
          retain: (flags & CLIP_CFG_F_RETAIN) !== 0,
          finalized: (flags & CLIP_CFG_F_FINALIZED) !== 0,
          ride: (flags & CLIP_CFG_F_RIDE) !== 0,
          packetTriggers,
        },
      };
    }
    case Q_CLIP_TRIGGERS: {
      // [what][n] then n x [class][id u16 LE][edge][action][flags][level i32 LE].
      const n = payload[1] ?? 0;
      if (n > CLIP_TRIG_MAX || payload.length !== RESP_CLIP_TRIGGERS_HDR + CLIP_TRIG_ENTRY_LEN * n) return null;
      const triggers = Array.from({ length: n }, (_, i): ClipTrigger => {
        const off = RESP_CLIP_TRIGGERS_HDR + CLIP_TRIG_ENTRY_LEN * i;
        const flags = payload[off + 5];
        return {
          cls: payload[off],
          id: u16le(payload, off + 1),
          edge: payload[off + 3] as Direction,
          action: payload[off + 4] as ClipTriggerAction,
          consume: (flags & CLIP_TRIG_F_CONSUME) !== 0,
          oncePerRun: (flags & CLIP_TRIG_F_RUN) !== 0,
          level: i32le(payload, off + 6),
        };
      });
      return { kind: 'clipTriggers', triggers };
    }
    case Q_OPTIONS: {
      if (payload.length < 2) return null;
      switch (payload[1]) {
        case OPT_IMPERFECT:
          // [what=9][id=0][allowed][over_capacity][clone_imperfect]
          if (payload.length < 5) return null;
          return {
            kind: 'imperfect',
            imperfect: {
              allowed: payload[2] !== 0,
              overCapacity: payload[3] !== 0,
              cloneImperfect: payload[4] !== 0,
            },
          };
        case OPT_MOVE_RIDE:
          // [what=9][id=1][timeout u16 LE ms]
          if (payload.length < 4) return null;
          return { kind: 'movementRiding', windowMs: u16le(payload, 2) };
        case OPT_EMIT:
          // [what=9][id=2][mode u8][fixed_hz u16][resolved_hz u16][force_hz u16][advertised_hz u16][force_active u8]
          if (payload.length < 12) return null;
          return {
            kind: 'emitPace',
            emit: {
              mode: emitModeFromU8(payload[2]),
              fixedHz: u16le(payload, 3),
              resolvedHz: u16le(payload, 5),
              forceHz: u16le(payload, 7),
              advertisedHz: u16le(payload, 9),
              forceActive: payload[11] !== 0,
            },
          };
        case OPT_BEARING:
          // [what=9][id=4][window u16 LE ms][mode u8]
          if (payload.length < 5) return null;
          return {
            kind: 'bearing',
            bearing: { windowMs: u16le(payload, 2), mode: bearingModeFromU8(payload[4]) ?? BearingMode.PerAxis },
          };
        case OPT_RENDER:
          // [what=9][id=5][mode u8][full u8][ready u8]
          if (payload.length < 5) return null;
          return {
            kind: 'render',
            render: {
              mode: renderModeFromU8(payload[2]),
              full: payload[3] !== 0,
              ready: payload[4] !== 0,
            },
          };
        case OPT_SPREAD:
          // [what=9][id=6][percent u16 LE][span_us u32 LE]
          if (payload.length < 8) return null;
          return {
            kind: 'spread',
            spread: { percent: u16le(payload, 2), spanUs: u32le(payload, 4) },
          };
        case OPT_EXACT_POLL:
          // [what=9][id=7][on u8]
          if (payload.length < 3) return null;
          return { kind: 'exactPolling', on: payload[2] !== 0 };
        default:
          return null;
      }
    }
    case Q_TRANSFORMS: {
      // [what][flags][n] then n x [op][sclass][sid u16 LE][dclass][did u16 LE][level i32 LE][amount i32 LE];
      // every read-back entry is live.
      if (payload.length < RESP_TRANSFORMS_HDR) return null;
      const n = payload[2];
      if (n > TRANSFORM_MAX_ENTRIES) return null;
      if (payload.length < RESP_TRANSFORMS_HDR + TRANSFORMS_ENTRY_LEN * n) return null;
      const entries: Transform[] = [];
      for (let i = 0; i < n; i++) {
        const off = RESP_TRANSFORMS_HDR + TRANSFORMS_ENTRY_LEN * i;
        const op = transformOpFromU8(payload[off]);
        if (op === null) continue; // an op a newer box added; skip this entry, read the rest
        entries.push({
          op,
          sclass: payload[off + 1],
          sid: u16le(payload, off + 2),
          dclass: payload[off + 4],
          did: u16le(payload, off + 5),
          level: i32le(payload, off + 7),
          amount: i32le(payload, off + 11),
        });
      }
      return { kind: 'transforms', transforms: { tableFull: (payload[1] & TF_F_FULL) !== 0, entries } };
    }
    case Q_REWRITE: {
      // [what][flags][gen][n] then n x [cls][id u16 LE][dir][action][mlen][off u16 LE][plen u16
      // LE][hits u16 LE].
      if (payload.length < RESP_REWRITE_HDR) return null;
      const n = payload[3];
      if (n > REWRITE_TAB_MAX) return null;
      if (payload.length < RESP_REWRITE_HDR + REWRITE_ENTRY_LEN * n) return null;
      const entries: RewriteRuleInfo[] = [];
      for (let i = 0; i < n; i++) {
        const off = RESP_REWRITE_HDR + REWRITE_ENTRY_LEN * i;
        entries.push({
          cls: payload[off],
          id: u16le(payload, off + 1),
          dir: directionFromU8(payload[off + 3]) ?? (payload[off + 3] as Direction),
          action: rewriteActionFromU8(payload[off + 4]),
          mlen: payload[off + 5],
          off: u16le(payload, off + 6),
          plen: u16le(payload, off + 8),
          hits: u16le(payload, off + 10),
        });
      }
      return {
        kind: 'rewrite',
        rewrite: { tableFull: (payload[1] & REWRITE_F_FULL) !== 0, gen: payload[2], entries },
      };
    }
    case Q_REWRITE_ENTRY: {
      // [what][index] then the REWRITE command body with state pinned to 1:
      // [cls][id u16 LE][dir][1][action][off u16 LE][mlen][match mlen][mask mlen][payload..].
      if (payload.length < 11) return null;
      const mlen = payload[10];
      if (payload.length < 11 + 2 * mlen) return null;
      const match = payload.slice(11, 11 + mlen);
      const mask = payload.slice(11 + mlen, 11 + 2 * mlen);
      const paylo = payload.slice(11 + 2 * mlen);
      return {
        kind: 'rewriteEntry',
        index: payload[1],
        rule: {
          cls: payload[2],
          id: u16le(payload, 3),
          dir: directionFromU8(payload[5]) ?? (payload[5] as Direction),
          action: rewriteActionFromU8(payload[7]) ?? 0,
          off: u16le(payload, 8),
          match,
          mask,
          payload: paylo,
        },
      };
    }
    case Q_PATCHES: {
      // [what][flags][n] then n x [section][cfg][index][offset u16 LE][len u16 LE]. len is a u16: a
      // report or configuration descriptor patch routinely exceeds 255 bytes.
      if (payload.length < RESP_PATCHES_HDR) return null;
      const n = payload[2];
      if (n > PATCHES_MAX) return null;
      if (payload.length < RESP_PATCHES_HDR + PATCHES_ENTRY_LEN * n) return null;
      const flags = payload[1];
      const entries: PatchInfo[] = [];
      for (let i = 0; i < n; i++) {
        const off = RESP_PATCHES_HDR + PATCHES_ENTRY_LEN * i;
        entries.push({
          section: patchSectionFromU8(payload[off]),
          cfg: payload[off + 1],
          index: payload[off + 2],
          offset: u16le(payload, off + 3),
          len: u16le(payload, off + 5),
        });
      }
      return {
        kind: 'patches',
        patches: {
          applied: (flags & PATCHES_F_APPLIED) !== 0,
          pending: (flags & PATCHES_F_PENDING) !== 0,
          refused: (flags & PATCHES_F_REFUSED) !== 0,
          tableFull: (flags & PATCHES_F_FULL) !== 0,
          entries,
        },
      };
    }
    case Q_PATCH_ENTRY: {
      // [what][list_index][section][cfg][index][offset u16 LE][bytes..], the PATCH command's shape.
      if (payload.length < 7) return null;
      return {
        kind: 'patchEntry',
        index: payload[1],
        patch: {
          section: patchSectionFromU8(payload[2]),
          cfg: payload[3],
          index: payload[4],
          offset: u16le(payload, 5),
          bytes: payload.slice(7),
        },
      };
    }
    default:
      return null;
  }
}

// One TRANSFER_RESP chunk; every chunk echoes the TRANSFER's SEQ. Null when shorter than its header.
export function parseTransferChunk(payload: Uint8Array): TransferChunk | null {
  if (payload.length < XFER_RESP_HDR) return null;
  return {
    ep: payload[0],
    status: payload[1],
    stage: payload[2],
    last: (payload[3] & XFER_LAST) !== 0,
    offset: u16le(payload, 4),
    data: payload.slice(XFER_RESP_HDR),
  };
}

// A TRANSFER's reply: data placed by offset, status and stage from the last chunk; null if one is missing.
export function assembleTransfer(chunks: TransferChunk[]): TransferResult | null {
  const last = chunks.find((c) => c.last);
  if (!last) return null;
  let end = 0;
  for (const c of [...chunks].sort((a, b) => a.offset - b.offset)) {
    if (c.offset > end) return null;
    end = Math.max(end, c.offset + c.data.length);
  }
  const data = new Uint8Array(end);
  for (const c of chunks) data.set(c.data, c.offset);
  return { ep: last.ep, status: last.status, stage: last.stage, data };
}

// Parse a MOTION_EVENT payload (§4.10): [ts_us u32][clk u8][dx i16][dy i16][dz i16][dpan i16].
// Unsolicited.
export function parseMotionEvent(payload: Uint8Array): MotionEvent | null {
  if (payload.length < EVENT_HDR + 8) return null;
  return {
    tsUs: u32le(payload, 0),
    clk: clockDomainFromU8(payload[EVENT_TS_LEN]),
    dx: i16le(payload, EVENT_HDR),
    dy: i16le(payload, EVENT_HDR + 2),
    dz: i16le(payload, EVENT_HDR + 4),
    dpan: i16le(payload, EVENT_HDR + 6),
  };
}

// Parse a USAGE_EVENT payload (§4.10): [ts_us u32][clk u8][cls u8][dir u8][n u8] then
// n x [class u8][id u16 LE]. Unsolicited. Class and edge come from the HEADER: the empty snapshot
// (release of the last held usage) lists nothing to read them from.
export function parseUsageEvent(payload: Uint8Array): UsageSnapshot | null {
  if (payload.length < EVENT_HDR + 3) return null;
  const n = payload[EVENT_HDR + 2];
  if (payload.length < EVENT_HDR + 3 + 3 * n) return null;
  const usages: Usage[] = [];
  for (let i = 0; i < n; i++) {
    const off = EVENT_HDR + 3 + 3 * i;
    usages.push({ cls: payload[off], id: u16le(payload, off + 1) });
  }
  return {
    tsUs: u32le(payload, 0),
    clk: clockDomainFromU8(payload[EVENT_TS_LEN]),
    cls: payload[EVENT_HDR],
    dir: payload[EVENT_HDR + 1],
    usages,
  };
}

// Parse a PAD_EVENT payload (§4.19): [ts_us u32][clk u8][class u8][id u8][data..], the data fixed by class
// and id.
export function parsePadEvent(payload: Uint8Array): PadEvent | null {
  if (payload.length < EVENT_HDR + 2) return null;
  const cls = payload[EVENT_HDR];
  const id = payload[EVENT_HDR + 1];
  const value = padValue(cls, id, payload.subarray(EVENT_HDR + 2));
  return value && { tsUs: u32le(payload, 0), clk: clockDomainFromU8(payload[EVENT_TS_LEN]), cls, id, value };
}

function padValue(cls: number, id: number, d: Uint8Array): PadValue | null {
  if (cls === PAD_AXIS && d.length >= 12) {
    return { kind: 'axes', lx: i16le(d, 0), ly: i16le(d, 2), rx: i16le(d, 4), ry: i16le(d, 6), lt: u16le(d, 8), rt: u16le(d, 10) };
  }
  if (cls === PAD_MOTION && d.length >= 24) {
    return { kind: 'motion', gyro: [i32le(d, 0), i32le(d, 4), i32le(d, 8)], accel: [i32le(d, 12), i32le(d, 16), i32le(d, 20)] };
  }
  if (cls === PAD_TOUCH && d.length >= 5) return { kind: 'finger', down: d[0] !== 0, x: u16le(d, 1), y: u16le(d, 3) };
  if (cls !== PAD_OUT) return null;
  if (id <= PadOut.MotorRightTrigger) return d.length >= 4 ? { kind: 'motor', level: u16le(d, 0), ms: u16le(d, 2) } : null;
  if (id <= PadOut.HapticRight) return d.length >= 2 ? { kind: 'haptic', peak: u16le(d, 0) } : null;
  if (id <= PadOut.EffectRight) {
    if (d.length < 16) return null;
    return { kind: 'effect', type: padEffectFromU8(d[0]), start: d[1], end: d[2], strength: d[3], hz: d[4], effect: d.slice(5, 16) };
  }
  if (id === PadOut.LightColour) return d.length >= 3 ? { kind: 'colour', r: d[0], g: d[1], b: d[2] } : null;
  return id <= PadOut.LightGuide && d.length >= 1 ? { kind: 'light', level: d[0] } : null;
}

// Parse a TRAFFIC_EVENT payload (§4.10): [ts_us u32][clk u8][class u8][id u16 LE][dir u8][flags u8]
// [true_len u16 LE][bytes..].
export function parseTrafficEvent(payload: Uint8Array): TrafficEvent | null {
  if (payload.length < TRAFFIC_HDR_LEN) return null;
  return {
    tsUs: u32le(payload, 0),
    clk: clockDomainFromU8(payload[4]),
    cls: payload[5],
    id: u16le(payload, 6),
    dir: payload[8],
    flags: payload[9],
    trueLen: u16le(payload, 10),
    bytes: payload.slice(TRAFFIC_HDR_LEN),
  };
}

const textDecoder = new TextDecoder('utf-8', { fatal: false });

// Parse a LOG payload: [level u8][text UTF-8 (LEN-1)].
export function parseLog(payload: Uint8Array): LogLine {
  if (payload.length === 0) {
    return { level: LogLevel.Info, text: '' };
  }
  return {
    level: logLevelFromU8(payload[0]),
    text: textDecoder.decode(payload.subarray(1)),
  };
}
