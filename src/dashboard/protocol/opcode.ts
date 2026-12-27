// Frame opcodes and wire constants, pinned to the medius crate and ctrl_proto.h.

export const SOF = 0xa5;
export const MAX_PAYLOAD = 512;
// Protocol 12 adds the controller classes, MOVE to a controller, OUTPUT, PAD_EVENT and QUERY(CLIP_TRIGGERS); RESP(CAPS) is 29
// bytes and RESP(STATS) 41. Protocol 11 added OPTION(EXACT_POLL).
export const PROTO_VER = 12;

// The oldest wire this page will still open.
export const MIN_PROTO_VER = 5;

// INJECT class (the momentary-usage field kind) + MOVE motion (the relative-axis field kind).
export const INJ_BTN = 0;
export const INJ_KEY = 1;
export const INJ_MEDIA = 2;
export const INJ_AXIS = 3; // the mouse's axes, in the same (class, id) space; INJECT doesn't take it
// Controller classes (§3.16), in the (class, id) space INJECT, OUTPUT, LOCK, CATCH and TRANSFORM share.
export const PAD_BTN = 12;
export const PAD_AXIS = 13;
export const PAD_MOTION = 14;
export const PAD_TOUCH = 15;
export const PAD_OUT = 16;
// A keyboard's light, by its usage on HID's LED page (§3.16).
export const KEY_LIGHT = 17;
export const KEY_LIGHT_MAX = 63;
// Every id in a class.
export const CONTROL_ID_ANY = 0xffff;
export const MOTION_CURSOR = 0;
export const MOTION_WHEEL = 1;
export const MOTION_PAN = 2; // AC Pan (horizontal scroll)
// The motions below set a controller's control to a value that stays until the next MOVE for it (§3.1).
export const MOTION_LEFT_STICK = 3; // [x i32 LE][y i32 LE]
export const MOTION_RIGHT_STICK = 4;
export const MOTION_LEFT_TRIGGER = 5; // [v i32 LE]
export const MOTION_RIGHT_TRIGGER = 6;
export const MOTION_GYRO = 7; // [x i32 LE][y i32 LE][z i32 LE]
export const MOTION_ACCEL = 8;
export const MOTION_FIRST_FINGER = 9; // [x u16 LE][y u16 LE]
export const MOTION_SECOND_FINGER = 10;

// OUTPUT action (§3.17).
export const OUTPUT_RELEASE = 0; // no data: the device gets the game's value again
export const OUTPUT_SET = 1;

// MOVE flags (§3.1): the per-command movement-riding override, and any of them skips spreading. Applied in the
// order DISCARD, FLUSH, then the delta. FLUSH with DISCARD is a contradiction, and the box refuses the frame.
export const MV_F_NOW = 0x01;
export const MV_F_FLUSH = 0x02;
export const MV_F_DISCARD = 0x04;

export const Q_VERSION = 0;
export const Q_HEALTH = 1;
export const Q_DEVICE_INFO = 2;
export const Q_CAPS = 3; // unified: mouse + keyboard + per-class change_driven
export const Q_RATE = 4;
export const Q_STATS = 5;
export const Q_LOCKS = 6;
// RESP(LOCKS) entry (§4.8): [class u8][id u16 LE][dir u8][scale i16 LE].
export const LOCK_ENTRY_LEN = 6;
// Most entries one RESP(LOCKS) carries (§4.8): 2 + 85 x 6 fills the payload. Not a table size.
export const LOCKS_MAX = 85;
export const Q_CATCH = 7;
// selector 8 retired (was Q_KBD_CAPS; folded into Q_CAPS = 3)
export const Q_OPTIONS = 9; // persistent box options: QUERY [Q_OPTIONS][id] -> RESP [Q_OPTIONS][id][value..]
export const Q_CLIP = 10; // buffered clip status (§4.15): engine state, ring accounting, held usages, config
export const Q_FIRMWARE = 11; // both chips' versions + which app slot each booted (§4.16)
export const Q_REWRITE = 12; // rewrite-rule table summary (RESP(REWRITE): flags + gen + list, §4.17)
export const Q_REWRITE_ENTRY = 13; // one rewrite rule in full, in the REWRITE command's shape (§4.17)
export const Q_PATCHES = 14; // descriptor-patch set summary (RESP(PATCHES): flags + list, §4.17)
export const Q_PATCH_ENTRY = 15; // one descriptor patch in full, in the PATCH command's shape (§4.17)
export const Q_TRANSFORMS = 16; // field-transform table (RESP(TRANSFORMS): flags + list, §4.18)
export const Q_CLIP_TRIGGERS = 17; // the clip's trigger bindings except packet triggers, which RESP(CLIP) lists (§4.15)

// CLIP_CTRL engine verbs (§3.11); ops 0..5 double as a trigger binding's `action`.
export enum ClipOp {
  Start = 0,
  Stop = 1,
  Pause = 2,
  Resume = 3,
  Restart = 4,
  Toggle = 5, // highest value a trigger `action` may carry
  Clear = 6, // discard the loaded clip, free the ring, clear FAULTED
  Finalize = 7, // close a retained clip: fix the write head as the clip end
}

// CLIP_SET scalar setting ids (§3.11), shaped like OPTION: one whole-value write per id.
export const CLIP_SET_AUTOLOCK = 0; // value = CLIP_LOCK_* scope bits
export const CLIP_SET_LOOP = 1; // value != 0
export const CLIP_SET_RETAIN = 2; // value != 0 (0 = streaming, the default)
export const CLIP_SET_RIDE = 3; // value != 0 = clip motion waits to ride a native report (0 = the box's clock, the default)
// CLIP_TRIGGER binding set (§3.11), shaped like LOCK. Keyed by (class, id, edge) and the sign of the level.
export const CLIP_TRIG_MAX = 32;
export const CLIP_TRIG_F_PRESENT = 0x01; // set = add/overwrite, clear = remove
export const CLIP_TRIG_F_CONSUME = 0x02; // suppress the trigger input from the game
export const CLIP_TRIG_F_RUN = 0x04; // packet and motion triggers: the verb runs on the first of a run of matches
// A traffic class (4..9) in the class byte makes the binding a packet trigger, keyed by (class, id,
// dir, mlen, match, mask).
export const CLIP_PKT_TRIG_MAX = 8;
export const CLIP_PKT_MATCH_MAX = 16; // one masked head, as wide as a rewrite rule's
export const CLIP_PKT_MATCH_POOL = 112;

// Autolock scope (the CLIP_SET_AUTOLOCK value): the groups a playing clip blocks.
export const CLIP_LOCK_AIM = 0x01; // the X and Y cursor axes
export const CLIP_LOCK_WHEEL = 0x02;
export const CLIP_LOCK_BUTTONS = 0x04;
export const CLIP_LOCK_KEYS = 0x08;
export const CLIP_LOCK_MEDIA = 0x10;
export const CLIP_LOCK_PAD_BUTTONS = 0x20;
export const CLIP_LOCK_PAD_AXES = 0x40; // the sticks and the triggers
export const CLIP_LOCK_PAD_MOTION = 0x80; // the gyro and the accelerometer
export const CLIP_LOCK_PAD_TOUCH = 0x100; // the fingers and their positions
export const CLIP_LOCK_PAD_OUTPUTS = 0x200; // every motor, haptic, trigger effect and light
export const CLIP_LOCK_KEY_LIGHTS = 0x400;
export const CLIP_LOCK_ALL = 0x7ff;

// Trigger binding wildcards, for switches alone: every switch, or every id of one switch class.
export const CLIP_COND_ANY_CLASS = 0xff;
export const CLIP_COND_ANY_ID = 0xffff;

export enum ClipState {
  Idle = 0,
  Playing = 1,
  Paused = 2,
  // An append SEQ gap or a ring overrun: the stream may be corrupt, so the engine refuses to play
  // it. Only CLIP_OP_CLEAR leaves this state.
  Faulted = 3,
}

// RESP(CLIP) config-section flags byte (§4.15).
export const CLIP_CFG_F_LOOP = 0x01;
export const CLIP_CFG_F_RETAIN = 0x02;
export const CLIP_CFG_F_FINALIZED = 0x04;
export const CLIP_CFG_F_RIDE = 0x08;

// Clip entry tags (§3.11). Tag 0 is a gap run; a content tick's tag is a nonzero field-flags byte,
// so a fieldless content tick cannot be encoded: it would read back as a gap.
export const CLIP_TAG_GAP = 0x00;
export const CLIP_F_XY = 0x01;
export const CLIP_F_WHEEL = 0x02;
export const CLIP_F_EDGES = 0x04;
export const CLIP_F_PAN = 0x08;
export const CLIP_F_RAW = 0x10; // [n] then n x [ep_num][dir][len u16][bytes]: RAW's payload, length explicit
export const CLIP_F_XFER = 0x20; // [n] then n x [ep][setup 8][OUT data]: TRANSFER's payload without the timeout
export const CLIP_F_MOVES = 0x40; // [n] then n x [motion][fields]: a controller MOVE's payload without its flags
export const CLIP_F_OUTPUTS = 0x80; // [n] then n x an OUTPUT payload
export const CLIP_EDGES_MAX = 8;
export const CLIP_RAW_MAX = 8;
export const CLIP_ITEMS_MAX = 16; // most moves, and most outputs, in one tick
// An entry fits in one CLIP_APPEND payload.
export const CLIP_ENTRY_MAX = MAX_PAYLOAD;

// Held usages in one RESP(CLIP) snapshot, and the reply's fixed scalar prefix (held_n is its last byte).
export const CLIP_HELD_MAX = 40;
export const RESP_CLIP_HDR = 31;
// RESP(CLIP_TRIGGERS): [17][n u8] then n x [class][id u16][edge][action][flags][level i32] (§4.15).
export const RESP_CLIP_TRIGGERS_HDR = 2;
export const CLIP_TRIG_ENTRY_LEN = 10;
// RESP(CLIP) bytes ahead of a packet trigger's match: the command's eight and hits u16.
export const CLIP_PKT_TRIG_ENTRY = 10;

// An unknown state byte reads as Faulted, so the UI never offers Start on it.
export function clipStateFromU8(v: number): ClipState {
  switch (v) {
    case 0:
      return ClipState.Idle;
    case 1:
      return ClipState.Playing;
    case 2:
      return ClipState.Paused;
    default:
      return ClipState.Faulted;
  }
}

// OPTION ids (§3.10): persistent box options set via OPTION, read via Q_OPTIONS. The value is id-specific.
export const OPT_IMPERFECT = 0; // value [allow u8]
export const OPT_MOVE_RIDE = 1; // value [timeout u16 LE ms], 0 = off
export const OPT_EMIT = 2; // value [mode u8][rate_hz u16 LE][force_hz u16 LE]; mode 0 learned / 1 interval / 2 fixed
export const OPT_NAME = 3; // value [name ascii 1..32]; 0 value bytes clears it (read via RESP(VERSION), not Q_OPTIONS)
export const OPT_BEARING = 4; // value [window u16 LE ms][mode u8]; what the With/Against lock directions are measured against (§3.12)
export const OPT_RENDER = 5; // value [mode u8][full u8]; the texture motion is rendered with (§3.10)
export const OPT_SPREAD = 6; // value [percent u16 LE]; share of the command interval an injected delta is released across (§3.10)
export const OPT_EXACT_POLL = 7; // value [on u8]; 1 polls the real device in step with the PC's reads (default), 0 polls it every frame without waiting for the PC (§3.10)
// The protocol that added OPTION(EXACT_POLL): a box on an older one never answers its query.
export const EXACT_POLL_PROTO = 11;

// The box name's length bounds (§3.10): 1..32 printable ASCII bytes.
export const NAME_MAX = 32;

// OPTION(EMIT) emit-rate pacing modes (§3.10). Fixed snaps to 1000/n Hz and is capped at 1000.
export enum EmitMode {
  Learned = 0, // pace to the learnt native report rate (default)
  Interval = 1, // follow the cloned mouse's bInterval poll rate
  Fixed = 2, // pace at a fixed rate_hz
  Rendered = 3, // v3.3.0 alone: paced by the renderer, a mode withdrawn after that release
}

// OPTION(RENDER)'s mode: Off is the paced fill; the rest render the learned native texture and differ
// only in the onboard path smoother. The box boots at Despiked.
export enum RenderMode {
  Off = 0,
  Stock = 1,
  Despiked = 2,
  Unsmoothed = 3,
}

export function renderModeFromU8(render: number): RenderMode | null {
  switch (render) {
    case 0:
      return RenderMode.Off;
    case 1:
      return RenderMode.Stock;
    case 2:
      return RenderMode.Despiked;
    case 3:
      return RenderMode.Unsmoothed;
    default:
      return null;
  }
}

export function emitModeFromU8(value: number): EmitMode | null {
  switch (value) {
    case 0:
      return EmitMode.Learned;
    case 1:
      return EmitMode.Interval;
    case 2:
      return EmitMode.Fixed;
    case 3:
      return EmitMode.Rendered;
    default:
      return null;
  }
}

export const H_LINK_UP = 0x01;
export const H_MOUSE_ATT = 0x02;
export const H_CLONE_CFG = 0x04;
export const H_INJECT_ON = 0x08;
export const H_RATE_CONFIDENT = 0x10;
export const H_LOCK_ON = 0x20;
export const H_CATCH_ON = 0x40;
export const H_KBD_ATT = 0x80;
// HEALTH is a u16 from proto 7 (RESP(HEALTH) carries [what][flags u16 LE]); the high byte carries the
// advanced control layer's state and the field-transform flag.
export const H_REWRITE_ON = 0x0100; // the rewrite-rule table is non-empty
export const H_PATCH_ON = 0x0200; // the clone is serving a descriptor-patch set (RESP(PATCHES) b0)
export const H_TRANSFORM_ON = 0x0400; // a field transform is active
export const H_PAD_ATT = 0x0800; // a controller is connected

// DEVICE_INFO flags (§4.3).
export const DI_HAS_SERIAL = 0x01;
export const DI_HAS_BOS = 0x02;

// DEVICE_INFO primary_kind (§4.3): the cloned device's Boot-interface bInterfaceProtocol.
export const DEVICE_KIND_UNKNOWN = 0;
export const DEVICE_KIND_KEYBOARD = 1;
export const DEVICE_KIND_MOUSE = 2;
export const DEVICE_KIND_PAD = 3;

// CAPS axis_flags (§4.4).
export const CAP_X = 0x01;
export const CAP_Y = 0x02;
export const CAP_WHEEL = 0x04;
export const CAP_REPORT_ID = 0x08;
export const CAP_PAN = 0x10;

// CAPS kbd_flags (§4.4). n_keys 0xff means an NKRO bitmap.
export const KBC_NKRO = 0x01;
export const KBC_CONSUMER = 0x02;
export const KBC_SYSTEM = 0x04;
export const KBC_REPORT_ID = 0x08;

// CAPS change_driven byte (§4.4), per class.
export const CAPS_CD_MOUSE = 0x01;
export const CAPS_CD_KBD = 0x02;

// RATE flags (§4.5).
export const RATE_CONFIDENT = 0x01;
export const RATE_CHANGE_DRIVEN = 0x02;

// REWRITE action (§3.14): what a matched rule does to the packet.
export enum RewriteAction {
  Pass = 0, // matched a broader rule but leaves the packet untouched
  Drop = 1, // report class: the packet is not delivered
  Patch = 2, // overwrite the payload bytes at the offset, length preserved (control: an OUT data stage)
  Replace = 3, // the packet becomes the payload (control: overwrites the start of an OUT data stage, wLength kept)
  Answer = 4, // control: answer from the payload without asking the device
  Stall = 5, // control: protocol STALL
  Nak = 6, // control: NAK until the PC gives up
  ReplyPatch = 7, // control IN: overwrite the real device's reply at the offset
  ReplyReplace = 8, // control IN: replace the real device's reply with the payload
}
export const RW_ACTION_COUNT = 9;

export function rewriteActionFromU8(v: number): RewriteAction | null {
  return v >= 0 && v < RW_ACTION_COUNT ? (v as RewriteAction) : null;
}

// PATCH section (§3.14): which served descriptor a patch overwrites. Apply and Clear are engine verbs
// carried in the same section byte and handled before the store, never keys in it.
export enum PatchSection {
  Device = 0, // the 18-byte device descriptor (cfg/index ignored)
  Config = 1, // a configuration descriptor (cfg = configuration index)
  Report = 2, // an interface's report descriptor (cfg + index = interface number)
  String = 3, // a string descriptor (index = string index), the whole string
  Bos = 4, // the BOS descriptor (cfg/index ignored)
}
export const PATCH_SEC_COUNT = 5;
export const PATCH_APPLY = 0xfe; // present the clone again with the stored set, when it differs from the served one
export const PATCH_CLEAR = 0xff; // erase this device's set; a clone serving patches is presented again without them

// TRANSFORM op (§3.15): one control of the device to another, of any kind.
export enum TransformOp {
  Remap = 0, // the destination gets the source, which reads as untouched
  Swap = 1, // any two controls exchanged
  Copy = 2, // as Remap, and the source stays
}
export const TF_OP_COUNT = 3;
export const TF_UNIT = 65536; // `amount` as a factor: x1
export const TRANSFORM_MAX_ENTRIES = 32; // the box's table size; a further entry is refused
export const TF_F_FULL = 0x01; // RESP(TRANSFORMS).flags bit 0: the table is full
export const RESP_TRANSFORMS_HDR = 3; // [what][flags u8][n u8]
export const TRANSFORMS_ENTRY_LEN = 15; // [op][sclass][sid u16][dclass][did u16][level i32][amount i32], no state byte

export function transformOpFromU8(v: number): TransformOp | null {
  return v >= 0 && v < TF_OP_COUNT ? (v as TransformOp) : null;
}

export function patchSectionFromU8(v: number): PatchSection | null {
  return v >= 0 && v < PATCH_SEC_COUNT ? (v as PatchSection) : null;
}

// TRANSFER_RESP status, also a CLIP_XFER event's flags byte: how a control transfer ended.
export enum TransferStatus {
  Ok = 0x00,
  Busy = 0xf9, // the game PC's transfer held the pipe until the timeout (stage Setup), or took it in the stage named
  Suspended = 0xfa, // the game PC has the clone suspended, and the real device with it: nothing was sent
  Error = 0xfb, // the real device's packets were corrupt past three tries, or ran past the buffer asked for
  Refused = 0xfc, // never sent: opt-in off, timeout 0, short OUT data, an undeclared endpoint, or one already outstanding
  Stall = 0xfd, // the real device STALLed, in the stage named
  NoAnswer = 0xfe, // the real device NAKed until the timeout, in the stage named; or the host chip's reply was lost
  NoDevice = 0xff,
}

export enum TransferStage {
  Setup = 0,
  Data = 1,
  Status = 2,
}

// TRANSFER: [ep][timeout_ms u16 LE][setup 8][OUT data]; TRANSFER_RESP: [ep][status][stage][flags][offset u16 LE][data].
export const XFER_REQ_HDR = 11;
export const XFER_RESP_HDR = 6;
export const XFER_CHUNK_MAX = 448;
export const TRANSFER_OUT_MAX = MAX_PAYLOAD - XFER_REQ_HDR;
// TRANSFER_RESP flags bit 0: the reply's last chunk, the one whose status and stage are the outcome.
export const XFER_LAST = 0x01;
// How long the box waits on the real device; 0 is refused. The default is the medius crate's.
export const TRANSFER_TIMEOUT_MIN_MS = 1;
export const TRANSFER_TIMEOUT_MAX_MS = 0xffff;
export const TRANSFER_TIMEOUT_DEFAULT_MS = 1000;

// RESP(REWRITE) (§4.17): a 4-byte scalar header (what + flags + gen + n), then 12 bytes per rule.
export const REWRITE_TAB_MAX = 32; // agrees with the box's REWRITE_TAB_MAX
export const REWRITE_POOL = 2048; // bytes of rule payload the table holds, every rule's together
export const REWRITE_MATCH_MAX = 16; // the widest masked-match head a rule carries
export const RESP_REWRITE_HDR = 4;
export const REWRITE_ENTRY_LEN = 12;
export const REWRITE_F_FULL = 0x01; // the last add was refused for capacity (32 rules or the payload pool); the next change clears it

// RESP(PATCHES) (§4.17): a 3-byte scalar header (what + flags + n), then 7 bytes per patch. `len` is a
// u16: a report or configuration descriptor patch routinely exceeds 255 bytes.
export const PATCHES_MAX = 16; // agrees with the box's PATCH_MAX
export const PATCH_POOL = 1024; // bytes of patch data one device's set holds, every patch's together
export const RESP_PATCHES_HDR = 3;
export const PATCHES_ENTRY_LEN = 7;
export const PATCHES_F_APPLIED = 0x01; // the clone is serving a non-empty patched set
export const PATCHES_F_PENDING = 0x02; // the stored set differs from the one the clone serves
export const PATCHES_F_REFUSED = 0x04; // the stored set, unchanged since, failed a check; the clone serves it unpatched
export const PATCHES_F_FULL = 0x08; // the last add was refused for capacity (16 patches or the pool); the next change clears it

// RESET flag: the box also erases its persistent store and reboots (§3.4). An empty payload is the
// plain release.
export const RST_F_NVS = 0x01;

export enum FrameType {
  Move = 0x01,
  Inject = 0x03,
  Reset = 0x04,
  Query = 0x05,
  Resp = 0x06,
  RebootDl = 0x07,
  Log = 0x08,
  Led = 0x09,
  Lock = 0x0a,
  Catch = 0x0b,
  MotionEvent = 0x0c,
  UsageEvent = 0x0f,
  // 0x10 reserved (was ConsEvent; media folded into UsageEvent)
  Option = 0x11,
  ClipAppend = 0x12,
  ClipCtrl = 0x13,
  ClipSet = 0x14,
  ClipTrigger = 0x15,
  TrafficEvent = 0x16,
  Update = 0x17,
  UpdateResp = 0x18,
  // v3.4.0 advanced control layer (§3.14), gated on OPTION(IMPERFECT).
  Raw = 0x19, // [ep_num u8][dir u8][bytes...] put a raw report on a cloned endpoint
  Transfer = 0x1a, // [ep u8][timeout_ms u16 LE][setup 8][OUT data..] run a control request on the real device
  TransferResp = 0x1b, // [ep u8][status u8][stage u8][flags u8][offset u16 LE][data..] one chunk of the reply, SEQ-correlated
  Rewrite = 0x1c, // [cls][id u16][dir][state][action][off u16][mlen][match][mask][payload] a rewrite rule
  Patch = 0x1d, // [section][cfg][index][offset u16][bytes..] a descriptor patch
  Transform = 0x1e, // [op][sclass][sid u16][dclass][did u16][state], then [level i32][amount i32] or neither
  Output = 0x1f, // [class][id u16][action][data..] what the device is told: motors, effects, lights
  PadEvent = 0x20, // [ts_us u32][clk][class][id u8][data..] a caught controller value
}

// Byte width of the ts_us field every catch event frame leads with (§4.10).
export const EVENT_TS_LEN = 4;

// Byte width of the header every catch event frame shares: ts_us then the clk domain byte (§4.10).
export const EVENT_HDR = EVENT_TS_LEN + 1;

// The CATCH table's size (§3.9). CATCH has no reply, so a refusal shows as absence from RESP(CATCH)
// plus the table-full flag.
export const CATCH_TABLE_MAX = 32;

// RESP(CATCH) flags (§4.9).
export const CATCH_FLAG_TABLE_FULL = 0x01;

// RESP(CATCH) clk_age_ms sentinel (§4.9): no cross-chip clock estimate yet. Needed because no
// estimate and a true zero offset both report offset 0.
export const CLK_AGE_NONE = 0xffff;

// TRAFFIC_EVENT flags bit 0 for class VEND_BULK (§4.10): the last of its transfer. Bit 7 is TRAFFIC_F_RULE.
export const TRAFFIC_BULK_END = 0x01;
// TRAFFIC_EVENT flags bit 1 on the packet classes (§4.10): a zero-length packet. A HID_IN or EMIT event on a HID
// endpoint carries a report of up to 64 bytes whole, so there it can also be the one that ended the report.
export const TRAFFIC_F_ZLP = 0x02;

// TRAFFIC_EVENT flags bit 7 (§4.10), on every rewrite class: a rule changed, dropped, answered or
// refused the packet. A Pass rule, or a Patch that changed no byte, leaves it clear.
export const TRAFFIC_F_RULE = 0x80;

// UPDATE sub-ops (§3.13). The host chip's image is relayed over the inter-chip link.
export const OTA_OP_BEGIN = 0;
export const OTA_OP_DATA = 1;
export const OTA_OP_END = 2;
export const OTA_OP_ABORT = 3;
export const OTA_OP_ACTIVATE = 4;
export const OTA_TGT_DEVICE = 0;
export const OTA_TGT_HOST = 1;
// Image bytes per DATA frame: the frame's 512 less op, target and a 2-byte chunk index, rounded down
// to a multiple of four so every flash write on the box is aligned.
export const OTA_CHUNK = 504;
// DATA frames the box accepts before it must answer. Not a throughput knob: a flash page write stalls
// both cores for 0.3-0.7 ms while the RX FIFO holds 320 us of wire, so an unthrottled sender overruns it.
export const OTA_CREDIT = 16;
export const UPD_RESP_LEN = 7;
export const RESP_FIRMWARE_LEN = 17;

// UPDATE_RESP status bytes (§4.16).
export const UPD_OK = 0x00;
export const UPD_READY = 0x01;
export const UPD_ACK = 0x02;
export const UPD_STAGED = 0x03;
export const UPD_BUSY = 0x10;
export const UPD_NAMES: Record<number, string> = {
  0x00: 'ok',
  0x01: 'ready',
  0x02: 'ack',
  0x03: 'staged',
  0x10: 'busy',
  0x11: 'no-slot',
  0x12: 'too-big',
  0x13: 'seq-gap',
  0x14: 'write-failed',
  0x15: 'bad-sha',
  0x16: 'bad-image',
  0x17: 'link-down',
  0x18: 'timeout',
  0x19: 'nothing-staged',
  0x1a: 'bad-state',
  0x1b: 'on-probation',
  0x1c: 'untouched',
};

// TRAFFIC_EVENT flags bits 0-1 for class CONTROL (§4.10): the handshake the game PC received. Bit 7 is
// TRAFFIC_F_RULE. A CLIP_XFER event's whole flags byte is a TransferStatus.
export const TRAFFIC_CONTROL_OK = 0x00;
export const TRAFFIC_CONTROL_STALL = 0x01;
export const TRAFFIC_CONTROL_NAK = 0x02; // NAKed until the PC gave up
export const TRAFFIC_CONTROL_MASK = 0x03;

export function frameTypeFromU8(value: number): FrameType | null {
  switch (value) {
    case 0x01:
      return FrameType.Move;
    case 0x03:
      return FrameType.Inject;
    case 0x04:
      return FrameType.Reset;
    case 0x05:
      return FrameType.Query;
    case 0x06:
      return FrameType.Resp;
    case 0x07:
      return FrameType.RebootDl;
    case 0x08:
      return FrameType.Log;
    case 0x09:
      return FrameType.Led;
    case 0x0a:
      return FrameType.Lock;
    case 0x0b:
      return FrameType.Catch;
    case 0x0c:
      return FrameType.MotionEvent;
    case 0x0f:
      return FrameType.UsageEvent;
    case 0x11:
      return FrameType.Option;
    case 0x12:
      return FrameType.ClipAppend;
    case 0x13:
      return FrameType.ClipCtrl;
    case 0x14:
      return FrameType.ClipSet;
    case 0x15:
      return FrameType.ClipTrigger;
    case 0x16:
      return FrameType.TrafficEvent;
    case 0x17:
      return FrameType.Update;
    case 0x18:
      return FrameType.UpdateResp;
    case 0x19:
      return FrameType.Raw;
    case 0x1a:
      return FrameType.Transfer;
    case 0x1b:
      return FrameType.TransferResp;
    case 0x1c:
      return FrameType.Rewrite;
    case 0x1d:
      return FrameType.Patch;
    case 0x1e:
      return FrameType.Transform;
    case 0x1f:
      return FrameType.Output;
    case 0x20:
      return FrameType.PadEvent;
    default:
      return null;
  }
}
