// A tick is one native frame with a mouse, the report interval with a pad, else the OPTION(EMIT) fixed rate or 1 ms.
// The engine is soft state on a 1 s dead-man switch; the clip status poll is its keepalive.

import { For, Index, Show, createEffect, createMemo, createSignal } from 'solid-js';
import { A } from '@solidjs/router';
import { Button } from '../../../components/inputs/Button';
import { Checkbox } from '../../../components/inputs/Checkbox';
import { Chip } from '../../../components/display/Chip';
import { NumberInput } from '../../../components/inputs/NumberInput';
import { TextField } from '../../../components/inputs/TextField';
import {
  type ClipEntry,
  type ClipEntryFault,
  type ClipPacketTrigger,
  type ClipPacketTriggerFault,
  type ClipStatus,
  type ClipTrigger,
  type ClipTriggerAction,
  type Usage,
  Action,
  CATCH_ID_ANY,
  CLIP_COND_ANY_CLASS,
  CLIP_COND_ANY_ID,
  CLIP_EDGES_MAX,
  CLIP_ENTRY_MAX,
  CLIP_ITEMS_MAX,
  CLIP_LOCK_AIM,
  CLIP_LOCK_ALL,
  CLIP_LOCK_BUTTONS,
  CLIP_LOCK_KEYS,
  CLIP_LOCK_MEDIA,
  CLIP_LOCK_PAD_BUTTONS,
  CLIP_LOCK_PAD_MOTION,
  CLIP_LOCK_PAD_STICKS,
  CLIP_LOCK_WHEEL,
  CLIP_PKT_MATCH_MAX,
  CLIP_PKT_MATCH_POOL,
  CLIP_PKT_TRIG_MAX,
  CLIP_RAW_MAX,
  CLIP_SET_AUTOLOCK,
  CLIP_SET_LOOP,
  CLIP_SET_RETAIN,
  CLIP_SET_RIDE,
  CLIP_TRIG_MAX,
  CLIP_VERBS,
  CatchClass,
  ClipOp,
  ClipState,
  Direction,
  INJ_AXIS,
  INJ_BTN,
  INJ_KEY,
  INJ_MEDIA,
  KEYS,
  KEY_LIGHT,
  MEDIA,
  PAD_AXIS,
  PAD_BTN,
  PAD_MOTION,
  PAD_TOUCH,
  RenderMode,
  clipEntryFault,
  clipOpName,
  clipPacketDirOk,
  clipPacketTriggerFault,
  clipStateLabel,
  clipTriggerHasLevel,
  clipTriggerKind,
  encodeClipEntry,
  isTriggerAction,
  rewriteClassName,
  samePacketTrigger,
  sameTrigger,
  usageName,
} from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { createCommand } from './action';
import { BUS_EVENTS, controlName } from './controls';
import { ClipValueFields, createClipValueDraft } from './ClipValueFields';
import { isMove, settingText } from './padValues';
import { type Pad, createPad, spanDigits, unitLabel, valueSpan, valueText } from './pads';
import { createRefused } from './refused';
import { UsagePicker, offered, type PickerClass } from './UsagePicker';
import { Panel, Panels } from '../../shell/Panel';
import { Segmented } from '../../shell/Segmented';
import { Select } from '../../shell/Select';
import {
  RAW_DIR_BLURB,
  SETUP_DEFAULT,
  SETUP_FIELDS,
  TRAFFIC_CLASS_BLURB,
  TRAFFIC_CLASS_OPTIONS,
  decodeSetup,
  displayName,
  outDataBlurb,
  parseHex,
  parseMatchMask,
  parseNum,
  toHex,
  trafficDirWord,
  trafficIdLabel,
} from './hex';

const edgeClasses = (pad: Pad): PickerClass[] => [
  ...(pad.offersMouse() ? [{ value: INJ_BTN, label: 'Button', table: pad.buttons() }] : []),
  ...(pad.offersKeyboard()
    ? [
        { value: INJ_KEY, label: 'Key', table: KEYS },
        { value: INJ_MEDIA, label: 'Media', table: MEDIA },
      ]
    : []),
  ...pad.classes([PAD_BTN, PAD_TOUCH]),
];

const ANY: Record<number, string> = {
  [INJ_BTN]: 'Any button',
  [INJ_KEY]: 'Any key',
  [INJ_MEDIA]: 'Any media key',
  [PAD_BTN]: 'Any pad button',
  [PAD_TOUCH]: 'Any finger',
  [KEY_LIGHT]: 'Any keyboard light',
};

// Switches also take a whole-class binding, and any-input covers every switch.
const triggerClasses = (pad: Pad): PickerClass[] => [
  ...[
    { value: INJ_BTN, label: 'Button', table: pad.declared(INJ_BTN) },
    { value: INJ_AXIS, label: 'Axis', table: pad.declared(INJ_AXIS), hideId: true },
    { value: INJ_KEY, label: 'Key', table: pad.declared(INJ_KEY) },
    { value: INJ_MEDIA, label: 'Media', table: pad.declared(INJ_MEDIA) },
    ...pad.controls((cls, id) => clipTriggerKind(cls, id) !== null),
  ].filter((c) => c.table.length > 0).map((c) => (c.value in ANY ? { ...c, blanket: CLIP_COND_ANY_ID, blanketLabel: ANY[c.value] } : c)),
  { value: CatchClass.Bus, label: 'Bus event', table: BUS_EVENTS, hideId: true },
  {
    value: CLIP_COND_ANY_CLASS,
    label: 'Anything',
    table: [],
    blanket: CLIP_COND_ANY_ID,
    blanketLabel: 'Any input',
  },
];

const scopes = (pad: Pad): { bit: number; name: string }[] => [
  ...(pad.offersMouse()
    ? [
        { bit: CLIP_LOCK_AIM, name: 'Aim (X and Y)' },
        { bit: CLIP_LOCK_WHEEL, name: 'Wheel and pan' },
        { bit: CLIP_LOCK_BUTTONS, name: 'Buttons' },
      ]
    : []),
  ...(pad.offersKeyboard()
    ? [
        { bit: CLIP_LOCK_KEYS, name: 'Keys' },
        { bit: CLIP_LOCK_MEDIA, name: 'Media' },
      ]
    : []),
  ...(pad.ids(PAD_BTN).length ? [{ bit: CLIP_LOCK_PAD_BUTTONS, name: 'Pad buttons' }] : []),
  ...(pad.ids(PAD_AXIS).length ? [{ bit: CLIP_LOCK_PAD_STICKS, name: displayName(pad.axes().map((a) => `${a}s`).join(' and ')) }] : []),
  ...(pad.ids(PAD_MOTION).length + pad.ids(PAD_TOUCH).length
    ? [
        {
          bit: CLIP_LOCK_PAD_MOTION,
          name: displayName([...(pad.ids(PAD_MOTION).length ? ['pad motion'] : []), ...(pad.ids(PAD_TOUCH).length ? ['fingers'] : [])].join(' and ')),
        },
      ]
    : []),
];

const OPS: { op: ClipOp; name: string }[] = CLIP_VERBS.map((op) => ({
  op,
  name: displayName(clipOpName(op)),
}));

const ACTIONS = [
  { value: String(Action.Press), label: 'Press' },
  { value: String(Action.SoftRelease), label: 'Release' },
  { value: String(Action.ForceRelease), label: 'Mask' },
];

const RAW_DIRS = [
  { value: String(Direction.Positive), label: 'In' },
  { value: String(Direction.Negative), label: 'Out' },
];

// Codec refusals, in this card's field names.
const FAULT_TEXT: Record<ClipEntryFault, string> = {
  gap: 'A wait must be 1-65535 ticks.',
  edges: `A tick must carry ≤${CLIP_EDGES_MAX} buttons or keys.`,
  'raw-count': `A tick must carry ≤${CLIP_RAW_MAX} raw reports.`,
  empty: 'A tick must carry at least one field.',
  'raw-direction': 'Direction must be In or Out.',
  moves: `A tick must carry ≤${CLIP_ITEMS_MAX} pad values.`,
  outputs: `A tick must carry ≤${CLIP_ITEMS_MAX} outputs.`,
  'transfer-data': 'Out data must be wLength bytes, and blank for a request that reads.',
  'too-long': `A tick must encode to ≤${CLIP_ENTRY_MAX} bytes.`,
};

const entryText = (e: ClipEntry, pad: Pad): string => {
  if (e.kind === 'gap') return `Wait ${e.ticks}`;
  const parts: string[] = [];
  if (e.xy) parts.push(`move ${e.xy.dx},${e.xy.dy}`);
  if (e.wheel !== undefined) parts.push(`wheel ${e.wheel}`);
  if (e.pan !== undefined) parts.push(`pan ${e.pan}`);
  for (const ed of e.edges ?? []) {
    const verb = ed.action === Action.Press ? 'press' : ed.action === Action.ForceRelease ? 'mask' : 'release';
    parts.push(`${verb} ${usageName(ed.cls, ed.id, pad.kind())}`);
  }
  for (const s of [...(e.moves ?? []), ...(e.outputs ?? [])]) parts.push(settingText(s, pad));
  for (const r of e.raw ?? []) {
    parts.push(`raw ${r.dir === Direction.Negative ? 'out' : 'in'} ${r.ep}, ${r.bytes.length} B`);
  }
  for (const t of e.transfers ?? []) {
    parts.push(`transfer ${t.setup.bmRequestType & 0x80 ? 'in' : 'out'} ${t.ep}, ${t.setup.wLength} B`);
  }
  return displayName(parts.join(' + '));
};

const triggerName = (t: ClipTrigger, pad: Pad): string => {
  if (t.cls === CLIP_COND_ANY_CLASS) return 'any input';
  if (t.id === CLIP_COND_ANY_ID) return ANY[t.cls] ?? 'any input';
  if (t.cls === CatchClass.Bus) return `bus ${(BUS_EVENTS.find((e) => e.id === t.id)?.name ?? `event ${t.id}`).toLowerCase()}`;
  return controlName(t.cls, t.id, pad.kind());
};
const triggerEdge = (t: ClipTrigger): string => {
  const at = () => valueText(t.cls, t.id, t.level);
  switch (clipTriggerKind(t.cls, t.id)) {
    case 'event':
      return '';
    case 'motion':
      return ` past ${at()}${t.oncePerRun ? ', once per run' : ''}`;
    case 'value':
      return t.edge === Direction.Negative ? ` back from ${at()}` : ` past ${at()}`;
    default:
      if (t.edge === Direction.Both) return ' both edges';
      if (t.cls === KEY_LIGHT) return t.edge === Direction.Positive ? ' on' : ' off';
      return t.edge === Direction.Positive ? ' press' : ' release';
  }
};
const triggerText = (t: ClipTrigger, pad: Pad): string => {
  const op = OPS.find((o) => o.op === t.action)?.name ?? `op ${t.action}`;
  // CONSUME acts on edge 1 only, so an edge 2 binding's flag does nothing.
  const locks = t.consume && t.edge !== Direction.Negative;
  return displayName(`${triggerName(t, pad)}${triggerEdge(t)} -> ${op}${locks ? ' (consume)' : ''}`);
};

// Box refusals, in this card's field names.
const PKT_FAULT_TEXT: Record<ClipPacketTriggerFault, string> = {
  class: 'Class must be one of the six traffic classes.',
  direction: 'Direction must be Both, In or Out.',
  verb: 'That verb cannot be bound to a trigger.',
  'mask-length': 'Match and mask must be the same length.',
  'match-length': `Match and mask must be ≤${CLIP_PKT_MATCH_MAX} bytes.`,
  'class-direction': 'Direction must be one the class carries.',
  'match-outside-mask': 'Every bit set in the match must be set in the mask too, or no packet can match.',
  'consume-control': 'Consume needs a class other than Control.',
  'consume-opt-in': "Consume needs imperfect clones, on Device's Options tab.",
  'run-stream': 'Once per run needs a class other than Control, one id, and In or Out.',
  'run-selector': 'The match must be longer than the selector.',
  'run-condition': 'The mask must keep at least one bit past the selector, or the run never ends.',
  selector: 'A selector needs Once per run.',
  full: `All ${CLIP_PKT_TRIG_MAX} packet trigger slots are used. Remove one first.`,
  pool: `Packet triggers share ${CLIP_PKT_MATCH_POOL} match bytes. Remove one or shorten the match.`,
};

// A chip wider than its panel wraps, so direction and match go in the line below it.
const packetName = (t: ClipPacketTrigger): string => {
  const op = OPS.find((o) => o.op === t.action)?.name ?? `op ${t.action}`;
  return `${op} ${rewriteClassName(t.cls)} ${t.id === CATCH_ID_ANY ? 'any' : t.id}`;
};

const packetText = (t: ClipPacketTrigger): string => {
  const unit = t.cls === CatchClass.HidIn ? 'interface' : 'endpoint';
  const where = t.id === CATCH_ID_ANY ? `every ${unit}` : `${unit} ${t.id}`;
  const dir = t.dir === Direction.Both ? 'both directions' : trafficDirWord(t.dir);
  const what = t.match.length > 0 ? `bytes ${toHex(t.match)} under ${toHex(t.mask)}` : 'every packet';
  const does = [
    clipOpName(t.action),
    ...(t.oncePerRun ? [`once per run (selector ${t.selectorLen})`] : []),
    ...(t.consume ? ['consumes the packet'] : []),
  ];
  return `${displayName(rewriteClassName(t.cls))}, ${where}, ${dir}, ${what}: ${does.join(', ')}`;
};

// Classes that travel one way.
const DIR_WHY: Record<number, string> = {
  [CatchClass.HidIn]: 'Every HID in report travels In.',
  [CatchClass.HidOut]: 'Every HID out report travels Out.',
  [CatchClass.Emit]: 'Every emitted report travels In.',
};

// Read from the first status after the bind; null when the box holds the key with the sent verb and
// flags. An overwrite takes no slot or pool bytes, so only the opt-in refuses it.
const bindRefusal = (t: ClipPacketTrigger, c: ClipStatus): string | null => {
  const held = c.packetTriggers.find((h) => samePacketTrigger(h, t));
  if (
    held &&
    held.action === t.action &&
    held.consume === t.consume &&
    held.oncePerRun === t.oncePerRun &&
    held.selectorLen === t.selectorLen
  ) {
    return null;
  }
  const room = clipPacketTriggerFault(t, { imperfect: true, held: c.packetTriggers });
  const why =
    room === 'full' || room === 'pool'
      ? PKT_FAULT_TEXT[room]
      : t.consume
        ? 'It refuses a consuming trigger while imperfect clones are off.'
        : null;
  return why ? `The box did not take this trigger. ${why}` : 'The box did not take this trigger.';
};

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

// Hits are 16-bit and saturate.
const HITS_MAX = 0xffff;
const hitsText = (hits: number): string => (hits >= HITS_MAX ? `${HITS_MAX}+ hits` : plural(hits, 'hit'));

const bytesOf = (entries: ClipEntry[]): number =>
  entries.reduce((n, e) => n + (encodeClipEntry(e)?.length ?? 0), 0);

const DeviceClip = () => {
  const dash = useDashboard();
  const clip = dash.poll('clip');
  const bindings = dash.poll('clipTriggers');
  const triggers = () => bindings() ?? [];
  const clipUnreadable = dash.pollUnreadable('clip');
  const health = () => dash.health();
  const moveRide = dash.poll('moveRide');
  const render = dash.poll('render');
  const imperfect = dash.poll('imperfect');
  const ready = () => health()?.cloneConfigured === true;
  const allowed = () => imperfect()?.allowed === true;

  const [draft, setDraft] = createSignal<ClipEntry[]>([]);
  const [kind, setKind] = createSignal('move');
  const [dx, setDx] = createSignal(10);
  const [dy, setDy] = createSignal(0);
  const [dz, setDz] = createSignal(1);
  const [dpan, setDpan] = createSignal(1);
  const [gap, setGap] = createSignal(10);
  const [pickedEdge, setEdgeUsage] = createSignal<Usage>({ cls: INJ_BTN, id: 0 });
  const [edgeAction, setEdgeAction] = createSignal(String(Action.Press));
  const [rawEp, setRawEp] = createSignal(1);
  const [rawDir, setRawDir] = createSignal(String(Direction.Positive));
  const [rawBytes, setRawBytes] = createSignal('');
  const [xferEp, setXferEp] = createSignal(0);
  const [setup, setSetup] = createSignal<Record<string, string>>(SETUP_DEFAULT);
  const [outData, setOutData] = createSignal('');
  const setupType = () => parseNum(setup().type);
  // A picked kind can stop being offered (opt-in off, another clone); kindNow then falls back to the first.
  const pad = createPad(dash.poll('caps'), health);
  const value = createClipValueDraft(pad);
  const kinds = () => [
    ...(pad.offersMouse()
      ? [
          { value: 'move', label: 'Move' },
          { value: 'wheel', label: 'Wheel' },
          { value: 'pan', label: 'Pan' },
        ]
      : []),
    ...(value.controls().length ? [{ value: 'value', label: pad.cloned() ? 'Pad value' : 'Keyboard light' }] : []),
    { value: 'gap', label: 'Wait' },
    ...(edgeClasses(pad).length ? [{ value: 'edge', label: pad.offersKeyboard() ? 'Button or key' : 'Button' }] : []),
    ...(allowed()
      ? [
          { value: 'raw', label: 'Raw report' },
          { value: 'transfer', label: 'Control transfer' },
        ]
      : []),
  ];
  const kindNow = () => (kinds().some((k) => k.value === kind()) ? kind() : kinds()[0].value);
  const edgeUsage = () => offered(edgeClasses(pad), pickedEdge());

  const [pickedTrigger, setTrigUsage] = createSignal<Usage>({ cls: INJ_BTN, id: 0 });
  const trigUsage = () => offered(triggerClasses(pad), pickedTrigger());
  const [trigEdge, setTrigEdge] = createSignal(String(Direction.Positive));
  const [trigOp, setTrigOp] = createSignal(String(ClipOp.Toggle));
  const [trigConsume, setTrigConsume] = createSignal(false);
  const [trigOnce, setTrigOnce] = createSignal(true);
  // Typed levels by control; an untouched control reads half its span, or 10 counts.
  const [levels, setLevels] = createSignal<Record<string, number>>({});
  const trigAt = () => `${trigUsage().cls}:${trigUsage().id}`;
  const trigFires = () => clipTriggerKind(trigUsage().cls, trigUsage().id);
  const trigSpan = () => valueSpan(trigUsage().cls, trigUsage().id);
  const trigLevel = () => levels()[trigAt()] ?? (trigFires() === 'motion' ? 10 : Math.max(1, Math.round(trigSpan().max / 2)));
  const edgeOptions = () => {
    const [up, down] =
      trigFires() === 'value' ? ['Past level', 'Back from level'] : trigUsage().cls === KEY_LIGHT ? ['On', 'Off'] : ['Press', 'Release'];
    return [
      { value: String(Direction.Positive), label: up },
      { value: String(Direction.Negative), label: down },
      ...(trigFires() === 'switch' ? [{ value: String(Direction.Both), label: 'Both' }] : []),
    ];
  };
  const hasEdge = () => trigFires() === 'switch' || trigFires() === 'value';
  const edgeNow = () => (hasEdge() && edgeOptions().some((o) => o.value === trigEdge()) ? Number(trigEdge()) : Direction.Positive) as Direction;
  // The box hides a control from the edge its trigger starts on, so a release or a fall has nothing to hide.
  const takesConsume = () => trigFires() !== 'event' && edgeNow() !== Direction.Negative;
  const pickedBinding = (): ClipTrigger => {
    const { cls, id } = trigUsage();
    return {
      cls,
      id,
      edge: edgeNow(),
      action: Number(trigOp()) as ClipTriggerAction,
      consume: takesConsume() && trigConsume(),
      oncePerRun: trigFires() === 'motion' && trigOnce(),
      level: clipTriggerHasLevel({ cls, id }) ? trigSpan().raw(trigLevel()) : 0,
    };
  };

  const [trigKind, setTrigKind] = createSignal('input');
  const [pktClass, setPktClass] = createSignal(TRAFFIC_CLASS_OPTIONS[0].value);
  const [pktAnyId, setPktAnyId] = createSignal('one');
  const [pktId, setPktId] = createSignal(0);
  const [pktDir, setPktDir] = createSignal(String(Direction.Both));
  const [pktMatch, setPktMatch] = createSignal('');
  const [pktMask, setPktMask] = createSignal('');
  const [pktConsume, setPktConsume] = createSignal(false);
  const [pktOnce, setPktOnce] = createSignal(false);
  const [pktSelector, setPktSelector] = createSignal(0);
  const pktCls = () => Number(pktClass());
  // A new class can lack the direction; fall back to Both, which every class takes.
  const choosePktClass = (v: string) => {
    setPktClass(v);
    if (!clipPacketDirOk(Number(v), Number(pktDir()) as Direction)) setPktDir(String(Direction.Both));
  };
  const pktDirOptions = () =>
    [
      { dir: Direction.Both, label: 'Both' },
      { dir: Direction.Positive, label: 'In' },
      { dir: Direction.Negative, label: 'Out' },
    ].map((o) => ({ value: String(o.dir), label: o.label, disabled: !clipPacketDirOk(pktCls(), o.dir) }));
  const packets = () => clip()?.packetTriggers ?? [];
  // Consuming drops traffic: it needs the opt-in and means nothing on a control request.
  const consumeWhy = (): string | null => {
    if (pktCls() === CatchClass.Control) return 'A control request always reaches the device.';
    if (!allowed()) return "Consuming a packet needs imperfect clones, on Device's Options tab. Watching one does not.";
    return null;
  };
  const consumeNow = () => pktConsume() && consumeWhy() === null;
  const pktBlurb = () => {
    const when = pktOnce()
      ? 'The verb runs on the first of a run of matching packets. The selector is the leading match bytes that pick the stream, such as a report ID.'
      : 'The verb runs on every matching packet.';
    const packet = consumeNow() ? 'A matched packet is not delivered.' : 'A matched packet is left untouched.';
    return `${when} ${packet}`;
  };

  // The counters are boot-lifetime, so show the difference from a baseline.
  const [base, setBase] = createSignal<ClipStatus | null>(null);
  const rebaseline = () => setBase(clip() ?? null);
  // Baseline on the first status, so earlier use doesn't count toward this clip.
  createEffect(() => {
    const c = clip();
    if (c && base() === null) setBase(c);
  });
  const delta = (pick: (s: ClipStatus) => number): number => {
    const now = clip();
    if (!now) return 0;
    const b = base();
    // A box reboot resets the counters, so a negative difference means the baseline is stale.
    return b ? Math.max(0, pick(now) - pick(b)) : pick(now);
  };

  const state = () => clip()?.state ?? ClipState.Idle;
  const loaded = () => (clip()?.totalBytes ?? 0) > 0;
  const finalized = () => clip()?.finalized === true;

  // Held until the box agrees, so two quick clicks don't race on the polled value.
  const [scopeEdit, setScopeEdit] = createSignal<number | null>(null);
  const scope = () => scopeEdit() ?? (clip()?.autolock ?? 0) & CLIP_LOCK_ALL;
  createEffect(() => {
    const want = scopeEdit();
    if (want !== null && ((clip()?.autolock ?? 0) & CLIP_LOCK_ALL) === want) setScopeEdit(null);
  });

  const [flagEdit, setFlagEdit] = createSignal<{ loop?: boolean; retain?: boolean; ride?: boolean }>(
    {},
  );
  const loopOn = () => flagEdit().loop ?? clip()?.loop === true;
  const retainOn = () => flagEdit().retain ?? clip()?.retain === true;
  const rideOn = () => flagEdit().ride ?? clip()?.ride === true;
  // Rendering takes the clip's cursor motion, leaving its ride setting only wheel and pan.
  const rendered = () =>
    render()?.ready === true && (render()?.mode ?? RenderMode.Off) !== RenderMode.Off;
  const riding = () => (moveRide() ?? 0) > 0;
  const cursorRides = () => riding() && (rendered() ? render()?.full !== true : rideOn());
  const wheelRides = () => riding() && rideOn();
  createEffect(() => {
    const c = clip();
    if (!c) return;
    const e = flagEdit();
    const next = { ...e };
    if (e.loop !== undefined && c.loop === e.loop) delete next.loop;
    if (e.retain !== undefined && c.retain === e.retain) delete next.retain;
    if (e.ride !== undefined && c.ride === e.ride) delete next.ride;
    if (Object.keys(next).length !== Object.keys(e).length) setFlagEdit(next);
  });

  const cmd = createCommand(() => {
    dash.refreshPoll('clip');
    dash.refreshPoll('clipTriggers');
  });
  const busy = cmd.busy;
  const { actedIn, follow, Refused } = createRefused(['clip-playback', 'clip-settings', 'clip-build', 'clip-triggers'], 'clip-playback');
  follow(cmd.error);

  const ctrl = (op: ClipOp) =>
    cmd.run(async () => {
      // Re-baselined, not nulled: the box never resets these counters.
      if (op === ClipOp.Clear) rebaseline();
      await dash.link()!.clipCtrl(op);
    });

  // The entry the pickers describe, or what is wrong with them.
  const pickedEntry = (): ClipEntry | string => {
    const k = kindNow();
    if (k === 'move') return { kind: 'tick', xy: { dx: dx(), dy: dy() } };
    if (k === 'wheel') return { kind: 'tick', wheel: dz() };
    if (k === 'pan') return { kind: 'tick', pan: dpan() };
    if (k === 'value') {
      const s = value.setting();
      return isMove(s) ? { kind: 'tick', moves: [s] } : { kind: 'tick', outputs: [s] };
    }
    if (k === 'gap') return { kind: 'gap', ticks: gap() };
    if (k === 'raw') {
      const bytes = parseHex(rawBytes());
      if (bytes === null) return 'Bytes must be hex.';
      if (bytes.length === 0) return 'Enter the bytes to send.';
      return { kind: 'tick', raw: [{ ep: rawEp(), dir: Number(rawDir()) as Direction, bytes }] };
    }
    if (k === 'transfer') {
      const fields = SETUP_FIELDS.map((f) => parseNum(setup()[f.key]));
      if (fields.some((f) => f === null)) return 'Every setup field must be a number.';
      const out = parseHex(outData());
      if (out === null) return 'Out data must be hex.';
      const [bmRequestType, bRequest, wValue, wIndex, wLength] = fields as number[];
      return {
        kind: 'tick',
        transfers: [{ ep: xferEp(), setup: { bmRequestType, bRequest, wValue, wIndex, wLength }, out }],
      };
    }
    const u = edgeUsage();
    return { kind: 'tick', edges: [{ cls: u.cls, id: u.id, action: Number(edgeAction()) as Action }] };
  };

  // Refused here: the box faults the whole clip on an entry it can't read.
  const addEntry = () => {
    const picked = pickedEntry();
    const fault = typeof picked === 'string' ? null : clipEntryFault(picked);
    const entry = fault ? FAULT_TEXT[fault] : picked;
    if (typeof entry === 'string') {
      cmd.run(() => Promise.reject(new Error(entry)));
      return;
    }
    cmd.clear();
    setDraft((d) => [...d, entry]);
  };

  const append = () =>
    cmd.run(async () => {
      const entries = draft();
      if (entries.length === 0) return;
      await dash.link()!.clipAppend(entries);
      setDraft([]);
      rebaseline();
    });

  const setScope = (bit: number, on: boolean) => {
    // Masked to the defined bits, as the box does, so the readback matches.
    const next = ((on ? scope() | bit : scope() & ~bit) & CLIP_LOCK_ALL) >>> 0;
    setScopeEdit(next);
    cmd.run(() => dash.link()!.clipSet(CLIP_SET_AUTOLOCK, next));
  };

  const setFlag = (id: number, on: boolean) => {
    // The box stores loop and replayable separately. Clearing loop along with replayable stops a hidden
    // loop flag coming back when replayable does.
    const dropLoop = id === CLIP_SET_RETAIN && !on && loopOn();
    const field =
      id === CLIP_SET_LOOP ? 'loop' : id === CLIP_SET_RETAIN ? 'retain' : id === CLIP_SET_RIDE ? 'ride' : null;
    if (field === null) return;   // not a boolean setting; autolock goes through setScope
    setFlagEdit((e) => ({
      ...e,
      [field]: on,
      ...(dropLoop ? { loop: false } : {}),
    }));
    cmd.run(async () => {
      await dash.link()!.clipSet(id, on ? 1 : 0);
      if (dropLoop) await dash.link()!.clipSet(CLIP_SET_LOOP, 0);
    });
  };

  const addTrigger = () => {
    setSentPacket(null);
    cmd.run(async () => {
      const t = pickedBinding();
      // The box sends no reply when it discards a binding, so refuse a bad one here.
      if (!isTriggerAction(t.action)) throw new Error('That verb cannot be bound to an input.');
      if (clipTriggerHasLevel(t) && t.level === 0) throw new Error("The level can't be 0.");
      await dash.link()!.clipTrigger(t);
    });
  };

  const removeTrigger = (t: ClipTrigger) => {
    setSentPacket(null);
    cmd.run(() => dash.link()!.clipUntrigger(t));
  };

  // The packet trigger the fields describe, or what is wrong with them.
  const pickedPacket = (): ClipPacketTrigger | string => {
    const head = parseMatchMask(pktMatch(), pktMask(), CLIP_PKT_MATCH_MAX);
    if (typeof head === 'string') return head;
    const action = Number(trigOp());
    if (!isTriggerAction(action)) return PKT_FAULT_TEXT.verb;
    return {
      cls: pktCls(),
      id: pktAnyId() === 'any' ? CATCH_ID_ANY : pktId(),
      dir: Number(pktDir()) as Direction,
      action,
      consume: consumeNow(),
      oncePerRun: pktOnce(),
      selectorLen: pktOnce() ? pktSelector() : 0,
      ...head,
    };
  };

  // CLIP_TRIGGER has no reply, and the box can drop a trigger on state read late (opt-in, slots, pool),
  // so a bind is checked against the next status. `before` is the status at the send.
  const [sentPacket, setSentPacket] = createSignal<{ trigger: ClipPacketTrigger; before: ClipStatus | null } | null>(
    null,
  );
  createEffect(() => {
    const c = clip();
    const sent = sentPacket();
    if (!sent || !c || c === sent.before) return;
    setSentPacket(null);
    const why = bindRefusal(sent.trigger, c);
    if (why === null) return;
    dash.refreshPoll('imperfect');
    cmd.run(() => Promise.reject(new Error(why)));
  });

  // Refused here for everything the fields decide.
  const addPacket = () => {
    setSentPacket(null);
    const picked = pickedPacket();
    const fault =
      typeof picked === 'string' ? null : clipPacketTriggerFault(picked, { imperfect: allowed(), held: packets() });
    const trigger = fault ? PKT_FAULT_TEXT[fault] : picked;
    if (typeof trigger === 'string') {
      cmd.run(() => Promise.reject(new Error(trigger)));
      return;
    }
    cmd.run(async () => {
      await dash.link()!.clipPacketTrigger(trigger);
      // The refresh strands any read already in flight, so the next status was read after the bind.
      dash.refreshPoll('clip');
      setSentPacket({ trigger, before: clip() });
    });
  };

  const removePacket = (t: ClipPacketTrigger) => {
    setSentPacket(null);
    cmd.run(() => dash.link()!.clipPacketUntrigger(t));
  };

  const clearTriggers = () => {
    setSentPacket(null);
    cmd.run(() => dash.link()!.clipClearTriggers());
  };

  // The box overwrites a binding with the same control, edge and level sign, so a full table takes a rebind.
  const replacing = createMemo(() => triggers().some((t) => sameTrigger(t, pickedBinding())));
  const trigFull = createMemo(() => triggers().length >= CLIP_TRIG_MAX && !replacing());

  // The key includes match and mask, so replacing is known only once both parse.
  const pktReplacing = createMemo(() => {
    const picked = pickedPacket();
    return typeof picked !== 'string' && packets().some((t) => samePacketTrigger(t, picked));
  });
  const pktFull = createMemo(() => packets().length >= CLIP_PKT_TRIG_MAX && !pktReplacing());
  const pktBytes = createMemo(() => packets().reduce((n, t) => n + t.match.length, 0));
  const onPacket = () => trigKind() === 'packet';

  const completeWhy = (): string | null => {
    if (finalized()) return 'Already marked complete.';
    if (!retainOn()) return 'Only a replayable clip can be marked complete. Turn on Replayable before the first tick.';
    if (!loaded()) return 'Send at least one tick first.';
    return null;
  };

  const draftBytes = createMemo(() => bytesOf(draft()));
  // Only once the ring size is known.
  const wontFit = createMemo(() => {
    const c = clip();
    return c ? draftBytes() > c.freeBytes : false;
  });

  // Removing the fully-wild binding is byte-identical to clear-all.
  const isWildcard = (t: ClipTrigger) =>
    t.cls === CLIP_COND_ANY_CLASS && t.id === CLIP_COND_ANY_ID && t.edge === Direction.Both;

  return (
    <Show when={dash.status() === 'connected'}>
      <div onPointerDown={actedIn} onKeyDown={actedIn} onClick={actedIn}>
        <Panels>
          <Show
            when={ready()}
            fallback={
              <Panel id="clip-playback" wide>
                <p class="mut">Clips need a cloned device. Plug one into USB3.</p>
              </Panel>
            }
          >
            <Show
              when={!clipUnreadable()}
              fallback={
                <Panel id="clip-playback" wide>
                  <p class="mut">
                    This box's firmware is too old for clip playback on this page.{' '}
                    <A href="/dashboard/update">Update the firmware</A> to use clip playback.
                  </p>
                </Panel>
              }
            >
              <Show
                when={clip()}
                fallback={
                  <Panel id="clip-playback" wide>
                    <p class="mut" data-search-skip>Reading...</p>
                  </Panel>
                }
              >

                <Panel id="clip-playback" title="Engine">
                  <div class="chips">
                    <Chip
                      variant={
                        state() === ClipState.Playing
                          ? 'success'
                          : state() === ClipState.Faulted
                            ? 'error'
                            : state() === ClipState.Paused
                              ? 'warning'
                              : 'neutral'
                      }
                    >
                      {clipStateLabel(state())}
                    </Chip>
                    <Chip variant="neutral">{clip()?.totalBytes ?? 0} B loaded</Chip>
                    <Chip variant="neutral">{clip()?.freeBytes ?? 0} B free</Chip>
                    <Show when={finalized()}>
                      <Chip variant="neutral">Complete</Chip>
                    </Show>
                    <Show when={clip()?.retain}>
                      <Chip variant="neutral">
                        {clip()!.totalBytes > 0
                          ? `${Math.round(((clip()!.played ?? 0) / clip()!.totalBytes) * 100)}% played`
                          : 'Not started'}
                      </Chip>
                    </Show>
                    <Chip variant={delta((s) => s.ticks) > 0 ? 'info' : 'neutral'}>
                      {plural(delta((s) => s.ticks), 'tick')}
                    </Chip>
                    <Show when={delta((s) => s.underruns) > 0}>
                      <Chip variant="warning">{plural(delta((s) => s.underruns), 'underrun')}</Chip>
                    </Show>
                    <Show when={delta((s) => s.overruns) > 0}>
                      <Chip variant="error">{plural(delta((s) => s.overruns), 'overrun')}</Chip>
                    </Show>
                    <Show when={delta((s) => s.seqGaps) > 0}>
                      <Chip variant="error">{plural(delta((s) => s.seqGaps), 'lost append')}</Chip>
                    </Show>
                    <Show when={delta((s) => s.xfers) > 0}>
                      <Chip variant="info">{plural(delta((s) => s.xfers), 'transfer')}</Chip>
                    </Show>
                    <Show when={delta((s) => s.xferErrs) > 0}>
                      <Chip variant="error">{plural(delta((s) => s.xferErrs), 'failed transfer')}</Chip>
                    </Show>
                    <Show when={delta((s) => s.gated) > 0}>
                      <Chip variant="warning">{plural(delta((s) => s.gated), 'discarded item')}</Chip>
                    </Show>
                  </div>

                  <Show when={state() === ClipState.Faulted}>
                    <div class="callout callout--danger" role="alert">
                      An append was lost or the ring overran, so the box stopped the stream (it may be
                      misaligned). Only Clear recovers, and Clear discards the clip.
                    </div>
                  </Show>

                  <Show when={(clip()?.held.length ?? 0) > 0}>
                    <p class="sublabel">Held by the clip</p>
                    <div class="chips">
                      <Index each={clip()?.held ?? []}>
                        {(u) => <Chip variant="warning">{usageName(u().cls, u().id, pad.kind())}</Chip>}
                      </Index>
                    </div>
                  </Show>

                  <div class="acts">
                    <For each={OPS}>
                      {(o) => (
                        <Button
                          variant={o.op === ClipOp.Start ? 'primary' : 'secondary'}
                          disabled={busy() || (o.op === ClipOp.Start && !loaded())}
                          onClick={() => ctrl(o.op)}
                        >
                          {o.name}
                        </Button>
                      )}
                    </For>
                    <Button variant="danger" disabled={busy()} onClick={() => ctrl(ClipOp.Clear)}>
                      Clear
                    </Button>
                  </div>
                  <Refused panel="clip-playback" />
                </Panel>

                <Panel id="clip-settings" title="Settings">
                  <div class="checks col">
                    <Checkbox
                      label="Replayable (kept after playing)"
                      checked={retainOn()}
                      disabled={busy() || loaded()}
                      title={loaded() ? 'Only changeable while the ring is empty. Clear the clip first.' : ''}
                      onChange={(on) => setFlag(CLIP_SET_RETAIN, on)}
                    />
                    <Checkbox
                      label="Loop"
                      checked={loopOn()}
                      disabled={busy() || !retainOn()}
                      onChange={(on) => setFlag(CLIP_SET_LOOP, on)}
                    />
                    <Show when={pad.offersMouse()}>
                      <Checkbox
                        label={rendered() ? 'Wheel and pan motion rides a native report' : 'Motion rides a native report'}
                        checked={rideOn()}
                        disabled={busy()}
                        onChange={(on) => setFlag(CLIP_SET_RIDE, on)}
                      />
                    </Show>
                  </div>
                  {/* Under the riding checkbox, so ticking it brings the warning in below the checkbox, not above
                      every panel. */}
                  <Show when={pad.offersMouse() && render() && (cursorRides() || wheelRides())}>
                    <div class="callout callout--warning">
                      {cursorRides() && rendered()
                        ? 'Movement riding is on and the box is rendering motion, so '
                        : 'Movement riding is on, so '}
                      {cursorRides() && wheelRides()
                        ? 'clip motion is'
                        : cursorRides()
                          ? "the clip's cursor motion is"
                          : "the clip's wheel and pan motion is"}{' '}
                      only emitted alongside native motion. Every other tick still plays.
                    </div>
                  </Show>

                  <div class="labelled">
                    <span class="field-l">Lock during playback</span>
                    <div class="checks col">
                      <For each={scopes(pad)}>
                        {(s) => (
                          <Checkbox
                            label={s.name}
                            checked={(scope() & s.bit) !== 0}
                            disabled={busy()}
                            onChange={(on) => setScope(s.bit, on)}
                          />
                        )}
                      </For>
                    </div>
                  </div>
                  <Refused panel="clip-settings" />
                </Panel>

                <Panel id="clip-build" title="Build">
                  <div class="labelled">
                    <span class="field-l">Tick</span>
                    <Select
                      label="Tick"
                      value={kindNow()}
                      onChange={setKind}
                      options={kinds()}
                    />
                  </div>
                  <Show when={!allowed()}>
                    <p class="mut">Raw report and control transfer ticks need <A href="/dashboard#imperfect-clone">imperfect clones</A>, on Device's Options tab.</p>
                  </Show>
                  <Show when={kindNow() === 'value'}>
                    <ClipValueFields draft={value} />
                  </Show>
                  <Show when={kindNow() !== 'edge' && kindNow() !== 'value'}>
                    <div class="fields">
                      <Show when={kindNow() === 'move'}>
                        <div class="fw-s">
                          <NumberInput label="dx" value={dx()} min={-32768} max={32767} precision={0} onChange={(v) => setDx(v ?? 0)} />
                        </div>
                        <div class="fw-s">
                          <NumberInput label="dy" value={dy()} min={-32768} max={32767} precision={0} onChange={(v) => setDy(v ?? 0)} />
                        </div>
                      </Show>
                      <Show when={kindNow() === 'wheel'}>
                        <div class="fw-s">
                          <NumberInput label="Detents" value={dz()} min={-32768} max={32767} precision={0} onChange={(v) => setDz(v ?? 0)} />
                        </div>
                      </Show>
                      <Show when={kindNow() === 'pan'}>
                        <div class="fw-s">
                          <NumberInput label="Detents" value={dpan()} min={-32768} max={32767} precision={0} onChange={(v) => setDpan(v ?? 0)} />
                        </div>
                      </Show>
                      <Show when={kindNow() === 'gap'}>
                        <div class="fw-s">
                          <NumberInput label="Ticks" value={gap()} min={1} max={65535} precision={0} onChange={(v) => setGap(v ?? 1)} />
                        </div>
                      </Show>
                      <Show when={kindNow() === 'raw'}>
                        <div class="fw-s">
                          <NumberInput
                            name="clip-raw-ep"
                            label="Endpoint"
                            value={rawEp()}
                            min={0}
                            max={15}
                            precision={0}
                            onChange={(v) => setRawEp(v ?? 0)}
                          />
                        </div>
                        <div class="grow">
                          <TextField
                            name="clip-raw-bytes"
                            label="Bytes (hex)"
                            value={rawBytes()}
                            onInput={setRawBytes}
                            placeholder="e.g. 01 00 05 00"
                          />
                        </div>
                      </Show>
                      <Show when={kindNow() === 'transfer'}>
                        <div class="fw-s">
                          <NumberInput
                            name="clip-xfer-ep"
                            label="Endpoint"
                            value={xferEp()}
                            min={0}
                            max={15}
                            precision={0}
                            onChange={(v) => setXferEp(v ?? 0)}
                          />
                        </div>
                        <For each={SETUP_FIELDS}>
                          {(f) => (
                            <div class="fw-s">
                              <TextField
                                name={`clip-xfer-${f.key}`}
                                label={f.label}
                                value={setup()[f.key]}
                                onInput={(v) => setSetup((prev) => ({ ...prev, [f.key]: v }))}
                                placeholder={f.placeholder}
                              />
                            </div>
                          )}
                        </For>
                      </Show>
                    </div>
                  </Show>
                  <Show when={kindNow() === 'raw'}>
                    <div class="labelled">
                      <span class="field-l">Direction</span>
                      <Segmented name="clip-raw-dir" label="Direction" value={rawDir()} onChange={setRawDir} options={RAW_DIRS} />
                    </div>
                    <p class="mut">{RAW_DIR_BLURB[Number(rawDir())]}</p>
                  </Show>
                  <Show when={kindNow() === 'transfer'}>
                    <p class="mut">
                      <Show when={setupType() !== null} fallback="bmRequestType must be a number.">
                        {decodeSetup(setupType()!, parseNum(setup().req))}
                      </Show>
                    </p>
                    <div>
                      <TextField
                        name="clip-xfer-out"
                        label="Out data (hex)"
                        value={outData()}
                        onInput={setOutData}
                        placeholder="e.g. 00 01"
                      />
                    </div>
                    <p class="mut">{outDataBlurb(setupType())}</p>
                  </Show>
                  <Show when={kindNow() === 'edge'}>
                    <UsagePicker name="clip-edge" classes={edgeClasses(pad)} value={edgeUsage()} onChange={setEdgeUsage} />
                    <div class="labelled">
                      <span class="field-l">Action</span>
                      <Segmented name="clip-edge-action" label="Action" value={edgeAction()} onChange={setEdgeAction} options={ACTIONS} />
                    </div>
                  </Show>
                  <div class="acts">
                    <Button variant="secondary" onClick={addEntry}>
                      Add
                    </Button>
                  </div>

                  <p class="sublabel">
                    Unsent <span data-search-skip>({plural(draft().length, 'tick')}, {draftBytes()} B)</span>
                  </p>
                  <Show when={draft().length > 0} fallback={<p class="mut" data-search-skip>Nothing built.</p>}>
                    <div class="chips">
                      <For each={draft()}>
                        {(e, i) => (
                          <Chip variant="info" onRemove={() => setDraft((d) => d.filter((_, j) => j !== i()))}>
                            {entryText(e, pad)}
                          </Chip>
                        )}
                      </For>
                    </div>
                  </Show>
                  <Show when={finalized()}>
                    <div class="callout callout--warning">
                      This clip is marked complete; the box drops anything more sent to it. Clear it to load
                      another.
                    </div>
                  </Show>
                  <Show when={wontFit()}>
                    <div class="callout callout--warning">
                      The unsent ticks need more than the ring has free.
                    </div>
                  </Show>
                  <div class="acts">
                    <Button
                      variant="primary"
                      disabled={busy() || draft().length === 0 || wontFit() || finalized()}
                      onClick={append}
                    >
                      Send
                    </Button>
                    <Button variant="subtle" disabled={draft().length === 0} onClick={() => setDraft([])}>
                      Discard
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={busy() || completeWhy() !== null}
                      title={completeWhy() ?? 'Set the clip end so playback stops or loops there'}
                      onClick={() => ctrl(ClipOp.Finalize)}
                    >
                      Mark complete
                    </Button>
                  </div>
                  <Refused panel="clip-build" />
                </Panel>

                <Panel id="clip-triggers" title="Triggers">
                  <Show
                    when={triggers().length + packets().length > 0}
                    fallback={<p class="mut" data-search-skip>No triggers bound.</p>}
                  >
                    <Show when={triggers().length > 0}>
                      <p class="sublabel">
                        Inputs ({triggers().length}/{CLIP_TRIG_MAX})
                      </p>
                      <div class="chips">
                        <Index each={triggers()}>
                          {(t) => (
                            <Chip variant="info" onRemove={() => removeTrigger(t())}>
                              {triggerText(t(), pad)}
                            </Chip>
                          )}
                        </Index>
                      </div>
                    </Show>
                    <Show when={triggers().some(isWildcard)}>
                      <p class="mut">
                        Removing the any-input binding clears every trigger, packet triggers included.
                      </p>
                    </Show>
                    <Show when={packets().length > 0}>
                      <p class="sublabel">
                        Packets ({packets().length}/{CLIP_PKT_TRIG_MAX}, {pktBytes()}/{CLIP_PKT_MATCH_POOL} match
                        bytes)
                      </p>
                      <Index each={packets()}>
                        {(t) => (
                          <div data-packet-trigger>
                            <div class="chips">
                              <Chip variant="info" onRemove={() => removePacket(t())}>
                                {packetName(t())}
                              </Chip>
                              <Chip variant={t().hits > 0 ? 'info' : 'neutral'}>{hitsText(t().hits)}</Chip>
                            </div>
                            <p class="mut wrap">{packetText(t())}</p>
                          </div>
                        )}
                      </Index>
                    </Show>
                  </Show>

                  <div class="labelled">
                    <span class="field-l">Fires on</span>
                    <Segmented
                      name="clip-trig-kind"
                      label="Fires on"
                      value={trigKind()}
                      onChange={setTrigKind}
                      options={[
                        { value: 'input', label: 'Input' },
                        { value: 'packet', label: 'Packet' },
                      ]}
                    />
                  </div>
                  <Show when={!onPacket()}>
                    <UsagePicker
                      name="clip-trigger"
                      classes={triggerClasses(pad)}
                      value={trigUsage()}
                      onChange={setTrigUsage}
                    />
                    <Show when={hasEdge()}>
                      <div class="labelled">
                        <span class="field-l">Edge</span>
                        <Segmented name="clip-trig-edge" label="Edge" value={String(edgeNow())} onChange={setTrigEdge} options={edgeOptions()} />
                      </div>
                    </Show>
                    <Show when={clipTriggerHasLevel(trigUsage())}>
                      <div class="fw-s">
                        <NumberInput
                          name="clip-trig-level"
                          label={unitLabel('Level', trigSpan())}
                          value={trigLevel()}
                          min={trigSpan().min < 0 ? -trigSpan().typed : 1}
                          max={trigSpan().typed}
                          precision={spanDigits(trigSpan())}
                          onChange={(v) => setLevels((was) => ({ ...was, [trigAt()]: v ?? 1 }))}
                        />
                      </div>
                    </Show>
                  </Show>
                  <Show when={onPacket()}>
                    <div class="labelled">
                      <span class="field-l">Class</span>
                      <Select label="Class" value={pktClass()} onChange={choosePktClass} options={TRAFFIC_CLASS_OPTIONS} />
                    </div>
                    <p class="mut">{TRAFFIC_CLASS_BLURB[pktCls()]}</p>
                    <div class="labelled">
                      <span class="field-l">Id</span>
                      <Segmented
                        name="clip-pkt-anyid"
                        label="Id"
                        value={pktAnyId()}
                        onChange={setPktAnyId}
                        options={[
                          { value: 'any', label: 'Every id' },
                          { value: 'one', label: 'One id' },
                        ]}
                      />
                      <Show when={pktAnyId() === 'one'}>
                        <div class="fw-m">
                          <NumberInput
                            name="clip-pkt-id"
                            label={trafficIdLabel(pktCls())}
                            value={pktId()}
                            min={0}
                            max={65534}
                            precision={0}
                            onChange={(v) => setPktId(v ?? 0)}
                          />
                        </div>
                      </Show>
                    </div>
                    <div class="labelled">
                      <span class="field-l">Direction</span>
                      <Segmented name="clip-pkt-dir" label="Direction" value={pktDir()} onChange={setPktDir} options={pktDirOptions()} />
                    </div>
                    <Show when={DIR_WHY[pktCls()]}>
                      <p class="mut">{DIR_WHY[pktCls()]}</p>
                    </Show>
                    <div class="fields">
                      <div class="grow">
                        <TextField
                          name="clip-pkt-match"
                          label="Match (hex)"
                          value={pktMatch()}
                          onInput={setPktMatch}
                          placeholder="e.g. 07 20"
                        />
                      </div>
                      <div class="grow">
                        <TextField
                          name="clip-pkt-mask"
                          label="Mask (hex)"
                          value={pktMask()}
                          onInput={setPktMask}
                          placeholder="e.g. ff 20"
                        />
                      </div>
                    </div>
                    <p class="mut">
                      Match and mask: same length, ≤{CLIP_PKT_MATCH_MAX} bytes. Blank matches every
                      packet on that address.
                    </p>
                  </Show>
                  <div class="labelled">
                    <span class="field-l">Runs</span>
                    <Select
                      label="Runs"
                      value={trigOp()}
                      onChange={setTrigOp}
                      options={OPS.map((o) => ({ value: String(o.op), label: o.name }))}
                    />
                  </div>
                  <Show when={!onPacket()}>
                    <Show when={takesConsume()}>
                      <div class="checks col">
                        <Checkbox label="Consume the trigger" checked={trigConsume()} onChange={setTrigConsume} />
                        <Show when={trigFires() === 'motion'}>
                          <Checkbox label="Once per run" title="Runs on the first of several reports in a row past the level." checked={trigOnce()} onChange={setTrigOnce} />
                        </Show>
                      </div>
                    </Show>
                  </Show>
                  <Show when={onPacket()}>
                    <div class="checks col">
                      <Checkbox
                        label="Consume the packet"
                        checked={consumeNow()}
                        disabled={consumeWhy() !== null}
                        onChange={setPktConsume}
                      />
                      <Checkbox label="Once per run" checked={pktOnce()} onChange={setPktOnce} />
                    </div>
                    <Show when={pktOnce()}>
                      <div class="fw-m">
                        <NumberInput
                          name="clip-pkt-selector"
                          label="Selector length"
                          value={pktSelector()}
                          min={0}
                          max={CLIP_PKT_MATCH_MAX - 1}
                          precision={0}
                          onChange={(v) => setPktSelector(v ?? 0)}
                        />
                      </div>
                    </Show>
                    <Show when={consumeWhy()}>
                      <p class="mut">{consumeWhy()}</p>
                    </Show>
                    <p class="mut">{pktBlurb()}</p>
                  </Show>
                  <div class="acts">
                    <Show
                      when={onPacket()}
                      fallback={
                        <Button variant="secondary" disabled={busy() || trigFull()} onClick={addTrigger}>
                          {replacing() ? 'Replace' : 'Bind'}
                        </Button>
                      }
                    >
                      <Button variant="secondary" disabled={busy() || pktFull()} onClick={addPacket}>
                        {pktReplacing() ? 'Replace' : 'Bind'}
                      </Button>
                    </Show>
                    <Button
                      variant="danger"
                      disabled={busy() || triggers().length + packets().length === 0}
                      onClick={clearTriggers}
                    >
                      Clear all
                    </Button>
                  </div>
                  <Show when={onPacket() ? pktFull() : trigFull()}>
                    <p class="mut">
                      All {onPacket() ? CLIP_PKT_TRIG_MAX : CLIP_TRIG_MAX} slots are used. Remove one first.
                    </p>
                  </Show>
                  <Show when={onPacket() && pktReplacing()}>
                    <p class="mut">
                      Already bound. A changed binding restarts its run and its hit count.
                    </p>
                  </Show>
                  <Refused panel="clip-triggers" />
                </Panel>

              </Show>
            </Show>
          </Show>
        </Panels>
      </div>
    </Show>
  );
};

export default DeviceClip;
