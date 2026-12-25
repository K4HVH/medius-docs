// The builder reaches what presets can't: one endpoint, one direction, another capture length. Each
// event shows its box stamp and clock, the only view of report spacing.

import { For, Index, Show, createEffect, createMemo, createSignal, on, onCleanup } from 'solid-js';
import { Button } from '../../../components/inputs/Button';
import { Chip } from '../../../components/display/Chip';
import { NumberInput } from '../../../components/inputs/NumberInput';
import {
  type CatchFilter,
  type CatchEntry,
  type PadEvent,
  type TrafficEvent,
  BusEventKind,
  CATCH_ID_ANY,
  CATCH_TABLE_MAX,
  CatchClass,
  ClockDomain,
  ControlStatus,
  Direction,
  INJ_BTN,
  INJ_KEY,
  INJ_MEDIA,
  KEY_LIGHT,
  Out,
  PAD_BTN,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  PAD_UNTIL_CHANGED,
  type PadKind,
  TRAFFIC_BULK_END,
  filterTraffic,
  filterTrafficClass,
  filterWatch,
  filterWatchAxes,
  filterWatchClass,
  isPadClass,
  padControlName,
  sameFilter,
  trafficControlStatus,
  trafficData,
  trafficRuleActed,
  trafficZlp,
  trafficSetup,
  trafficTransferStatus,
  trafficTruncated,
  transferStatusName,
  usageName,
} from '../../../dashboard/protocol';
import type { InputEventEntry } from './context';
import { useDashboard } from './context';
import { createCommand } from './action';
import { LitLights, PadOutput, PadValues, createPadLive } from './PadLive';
import { colourText } from './outputs';
import { createPad } from './pads';
import { offered } from './UsagePicker';
import { LogBox, logText } from '../../shell/LogBox';
import { Panel, Panels, Stack } from '../../shell/Panel';
import { Segmented } from '../../shell/Segmented';
import { Select } from '../../shell/Select';

// Byte presets capture the first 16 bytes: every byte of a busy endpoint would cost more of the shared
// control link than a browser log can use.
const PRESETS: Record<string, CatchFilter[]> = {
  input: [
    filterWatchAxes(),
    filterWatchClass(CatchClass.Button),
    filterWatchClass(CatchClass.Key),
    filterWatchClass(CatchClass.Media),
  ],
  buttons: [filterWatchClass(CatchClass.Button)],
  motion: [filterWatchAxes()],
  keys: [filterWatchClass(CatchClass.Key), filterWatchClass(CatchClass.Media)],
  traffic: [
    filterTrafficClass(CatchClass.HidIn, 16),
    filterTrafficClass(CatchClass.HidOut, 16),
    filterTrafficClass(CatchClass.VendorInterrupt, 16),
    filterTrafficClass(CatchClass.Control, 16),
    filterTrafficClass(CatchClass.ClipTransfer, 16),
  ],
  bus: [filterTrafficClass(CatchClass.Bus)],
  pad: [
    filterWatchClass(CatchClass.PadButton),
    filterWatchClass(CatchClass.PadAxis),
    filterWatchClass(CatchClass.PadTouch),
  ],
  'pad-motion': [filterWatchClass(CatchClass.PadMotion)],
  'pad-output': [filterWatchClass(CatchClass.PadOut)],
  'key-lights': [filterWatchClass(CatchClass.KeyLight)],
};

const CLASS_NAMES: Record<number, string> = {
  [CatchClass.Button]: 'buttons',
  [CatchClass.Key]: 'keys',
  [CatchClass.Media]: 'media',
  [CatchClass.Axis]: 'motion',
  [CatchClass.HidIn]: 'hid-in',
  [CatchClass.HidOut]: 'hid-out',
  [CatchClass.VendorInterrupt]: 'vendor-interrupt',
  [CatchClass.VendorBulk]: 'vendor-bulk',
  [CatchClass.Control]: 'control',
  [CatchClass.Emit]: 'emit',
  [CatchClass.Bus]: 'bus',
  [CatchClass.ClipTransfer]: 'clip-transfer',
  [CatchClass.PadButton]: 'pad-buttons',
  [CatchClass.PadAxis]: 'pad-sticks-triggers',
  [CatchClass.PadMotion]: 'pad-motion',
  [CatchClass.PadTouch]: 'pad-touch',
  [CatchClass.PadOut]: 'pad-output',
  [CatchClass.KeyLight]: 'key-lights',
  [CatchClass.Any]: 'everything',
};

// One control of these is picked by name; the other classes take an id.
const isNamedClass = (cls: number) => isPadClass(cls) || cls === KEY_LIGHT;
// These and classes 0-3 carry decoded events, not bytes, so they take no capture length.
const isInputClass = (cls: number) => cls <= CatchClass.Axis || isNamedClass(cls);
// A pad's sticks, triggers, motion and output come as values, with no edge to pick.
const isValueClass = (cls: number) =>
  cls === CatchClass.PadAxis || cls === CatchClass.PadMotion || cls === CatchClass.PadOut;

// A bare "id" invites an endpoint number where an interface number belongs.
const ID_MEANING: Record<number, string> = {
  [CatchClass.Button]: 'button id',
  [CatchClass.Key]: 'HID keycode',
  [CatchClass.Media]: 'Consumer usage',
  [CatchClass.Axis]: 'axis (0 X, 1 Y, 2 wheel, 3 pan)',
  [CatchClass.HidIn]: 'interface number',
  [CatchClass.HidOut]: 'endpoint number',
  [CatchClass.VendorInterrupt]: 'endpoint number',
  [CatchClass.VendorBulk]: 'endpoint number',
  [CatchClass.Control]: 'endpoint number (0 is EP0)',
  [CatchClass.Emit]: 'endpoint number',
  [CatchClass.Bus]: 'no id',
  [CatchClass.ClipTransfer]: 'endpoint number (0 is EP0)',
  [CatchClass.Any]: 'no id',
};

const BUS_KINDS: Record<BusEventKind, string> = {
  [BusEventKind.Reset]: 'reset',
  [BusEventKind.Suspend]: 'suspend',
  [BusEventKind.Resume]: 'resume',
  [BusEventKind.Configured]: 'configured',
  [BusEventKind.Deconfigured]: 'deconfigured',
  [BusEventKind.SetInterface]: 'set-interface',
  [BusEventKind.DeviceAttached]: 'dev-attached',
  [BusEventKind.DeviceDetached]: 'dev-detached',
  [BusEventKind.CloneUp]: 'clone-up',
  [BusEventKind.CloneDown]: 'clone-down',
};

const hex = (bytes: Uint8Array): string =>
  Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');

// The game PC's handshake, named unless it was a plain completion.
const CONTROL_WORDS: Record<ControlStatus, string> = {
  [ControlStatus.Ok]: '',
  [ControlStatus.Stall]: ' STALL',
  [ControlStatus.Nak]: ' NAK',
  [ControlStatus.Other]: ' handshake 3',
};

// Flags are per class. Control keeps its handshake in the low two bits beside the rule bit. A clip
// transfer's whole flags byte is its status, always named, OK included.
const trafficFlags = (t: TrafficEvent): string => {
  let out = '';
  const bits: string[] = [];
  if (t.cls === CatchClass.VendorBulk && t.flags & TRAFFIC_BULK_END) bits.push('end');
  if (trafficZlp(t)) bits.push('zlp');
  if (bits.length) out = ` ${bits.join('+')}`;
  const handshake = trafficControlStatus(t);
  if (handshake !== null) out = CONTROL_WORDS[handshake];
  const status = trafficTransferStatus(t);
  if (status !== null) {
    const name = transferStatusName(status);
    out = name ? ` ${name.toUpperCase()}` : ` status 0x${status.toString(16).padStart(2, '0')}`;
  }
  return trafficRuleActed(t) ? `${out} RULE` : out;
};

// Setup and data stage as two groups; a capture that cut the setup short shows one.
const trafficBytes = (t: TrafficEvent): string => {
  const setup = trafficSetup(t);
  if (!setup) return `[${hex(t.bytes)}]`;
  const data = trafficData(t);
  return data.length ? `[${hex(setup)}] [${hex(data)}]` : `[${hex(setup)}]`;
};

const padBody = (ev: PadEvent, pad: PadKind): string => {
  const v = ev.value;
  const name = CLASS_NAMES[ev.cls];
  const what = `${name} ${padControlName(pad, ev.cls, ev.id)}`;
  switch (v.kind) {
    case 'axes':
      return `${name} lx=${v.lx} ly=${v.ly} rx=${v.rx} ry=${v.ry} lt=${v.lt} rt=${v.rt}`;
    case 'motion':
      return `${name} gyro=${v.gyro.join(',')} accel=${v.accel.join(',')}`;
    case 'finger':
      return `${what} ${v.down ? 'down' : 'up'} x=${v.x} y=${v.y}`;
    case 'motor':
      return `${what} ${v.level} ${v.ms === PAD_UNTIL_CHANGED ? 'until changed' : `for ${v.ms} ms`}`;
    case 'haptic':
      return `${what} peak=${v.peak}`;
    case 'effect':
      return `${what} [${hex(v.effect)}]`;
    case 'colour':
      return `${what} ${colourText(v)}`;
    case 'light':
      return `${what} ${v.level}`;
  }
};

// Every event kind needs a branch, or it falls through to another kind's fields.
const eventBody = (e: InputEventEntry, pad: PadKind): string => {
  if (e.ev.kind === 'pad') return padBody(e.ev.pad, pad);
  if (e.ev.kind === 'motion') {
    const m = e.ev.motion;
    return `motion dx=${m.dx} dy=${m.dy} dz=${m.dz} dpan=${m.dpan}`;
  }
  if (e.ev.kind === 'traffic') {
    const t = e.ev.traffic;
    const name = CLASS_NAMES[t.cls] ?? `class ${t.cls}`;
    if (t.cls === CatchClass.Bus) {
      const kind = BUS_KINDS[t.flags as BusEventKind] ?? `kind ${t.flags}`;
      return `bus ${kind} ${hex(t.bytes)}`.trimEnd();
    }
    // bytes.length short of trueLen means the capture cut it, not that the packet was short.
    const cut = trafficTruncated(t) ? ` (+${t.trueLen - t.bytes.length} cut)` : '';
    const arrow = t.dir === Out ? 'out' : 'in';
    return `${name} ${arrow} 0x${t.id.toString(16)}${trafficFlags(t)} ${trafficBytes(t)}${cut}`;
  }
  const snap = e.ev.snapshot;
  const ids = snap.usages.map((u) => usageName(u.cls, u.id, pad)).join(isNamedClass(snap.cls) ? ', ' : ' ') || '(none)';
  // Direction Both marks the state sent as a subscription starts.
  return `${CLASS_NAMES[snap.cls] ?? 'usages'} [${ids}]${snap.dir === Direction.Both ? ' at start' : ''}`;
};

const eventStamp = ({ ev }: InputEventEntry): { tsUs: number; clk: ClockDomain } => {
  switch (ev.kind) {
    case 'motion':
      return ev.motion;
    case 'traffic':
      return ev.traffic;
    case 'pad':
      return ev.pad;
    case 'usages':
      return ev.snapshot;
  }
};

const covers = (filters: CatchFilter[], cls: number, id: number, dir?: Direction): boolean =>
  filters.some(
    (f) =>
      (f.cls === cls || f.cls === CatchClass.Any) &&
      (f.id === id || f.id === CATCH_ID_ANY) &&
      (dir === undefined || f.dir === dir || f.dir === Direction.Both),
  );

const ms = (us: number): string => (us / 1000).toFixed(3);

const classOption = (cls: number) => ({
  value: String(cls),
  label: `${CLASS_NAMES[cls]} (${cls === CatchClass.Any ? 'any' : cls})`,
});

const kindOf = ({ ev }: InputEventEntry): string => {
  if (ev.kind === 'motion') return 'Motion';
  if (ev.kind === 'traffic') return 'Traffic';
  const cls = ev.kind === 'pad' ? ev.pad.cls : ev.snapshot.cls;
  if (cls === INJ_BTN) return 'Buttons';
  if (cls === INJ_KEY) return 'Keys';
  if (cls === INJ_MEDIA) return 'Media';
  if (cls === PAD_OUT) return 'Game output';
  if (cls === KEY_LIGHT) return 'Keyboard lights';
  return cls === PAD_BTN ? 'Pad buttons' : 'Pad values';
};

const DeviceEventCatch = () => {
  const dash = useDashboard();
  const [mode, setMode] = createSignal('preset');
  const [preset, setPreset] = createSignal('input');
  const pad = createPad(dash.poll('caps'), dash.health);
  const padPreset = () =>
    [
      ...(pad.ids(PAD_BTN).length ? ['buttons'] : []),
      ...pad.axes().map((a) => `${a}s`),
      ...(pad.ids(PAD_TOUCH).length ? ['fingers'] : []),
    ].join(', ');
  const presets = () => [
    ...(pad.offersMouse() || pad.offersKeyboard()
      ? [
          { value: 'input', label: 'All input' },
          { value: 'buttons', label: 'Buttons' },
          { value: 'motion', label: 'Cursor, wheel, pan' },
          { value: 'keys', label: 'Keyboard + media' },
        ]
      : []),
    ...(pad.cloned() ? [{ value: 'pad', label: `Pad ${padPreset()}` }] : []),
    ...(pad.ids(PAD_MOTION).length ? [{ value: 'pad-motion', label: 'Pad motion' }] : []),
    ...(pad.ids(PAD_OUT).length ? [{ value: 'pad-output', label: 'Game output' }] : []),
    ...(pad.ids(KEY_LIGHT).length ? [{ value: 'key-lights', label: 'Keyboard lights' }] : []),
    { value: 'traffic', label: 'Raw endpoints' },
    { value: 'bus', label: 'Bus events' },
  ];
  const presetNow = () => (presets().some((p) => p.value === preset()) ? preset() : presets()[0].value);
  const has = (cls: number): boolean => {
    if (isNamedClass(cls)) return pad.ids(cls).length > 0;
    if (cls === CatchClass.Button || cls === CatchClass.Axis) return pad.offersMouse();
    return (cls !== CatchClass.Key && cls !== CatchClass.Media) || pad.offersKeyboard();
  };
  const classOptions = () => Object.keys(CLASS_NAMES).map(Number).filter(has).map(classOption);
  const [custom, setCustom] = createSignal<CatchFilter[]>([]);
  const [streaming, setStreaming] = createSignal(false);
  // The box's live subscription; the picker matches it only between Watch and Stop.
  const [active, setActive] = createSignal<CatchFilter[]>([]);

  // The custom entry under construction.
  const [cls, setCls] = createSignal(CatchClass.HidIn as number);
  const [anyId, setAnyId] = createSignal('any');
  const [id, setId] = createSignal(0);
  const [padPick, setPadPick] = createSignal(0);
  const padId = () => offered(pad.classes([cls()]), { cls: cls(), id: padPick() }).id;
  const [dir, setDir] = createSignal(String(Direction.Both));
  const [capture, setCapture] = createSignal(16);

  const catchState = () => (streaming() ? state() : null);
  const state = dash.poll('catch');
  // Read once after subscribing. A poll in flight at Watch would land the previous, empty table, and
  // every entry would read as refused.
  const [accepted, setAccepted] = createSignal<CatchEntry[] | null>(null);
  const [droppedByBox, setDroppedByBox] = createSignal(false);

  const chosen = (): CatchFilter[] => (mode() === 'preset' ? PRESETS[presetNow()].filter((f) => has(f.cls)) : custom());

  // Bumped by stop and unmount, so a pending start can tell it is stale.
  let generation = 0;

  const start = async () => {
    const gen = ++generation;
    const filters = chosen();
    if (filters.length === 0) return;
    dash.clearInputEvents();
    live.reset();
    setAccepted(null);
    setDroppedByBox(false);
    setActive(filters);
    setStreaming(true);
    await dash.link()?.uncatch();
    for (const f of filters) {
      if (gen !== generation) return;
      await dash.link()?.catch(f);
    }
    if (gen !== generation) return;
    // The box took every entry; a lost confirmation leaves the stream running unconfirmed.
    const confirmed = await dash.link()?.queryCatch().catch(() => null);
    if (gen !== generation || !confirmed) return;
    setAccepted(confirmed.entries);
    dash.refreshPoll('catch');
  };

  const ended = () => {
    setStreaming(false);
    setActive([]);
    setAccepted(null);
    live.reset();
  };

  const stop = async () => {
    generation++;
    ended();
    await dash.link()?.uncatch();
    dash.refreshPoll('catch');
  };

  // A refused subscription goes back to Watch, so the log isn't left waiting on nothing. It also drops
  // any entries the box took before the refusal.
  const cmd = createCommand();
  const watch = () =>
    cmd.run(() => {
      // start() takes the next generation; a Stop or Watch since then owns the state.
      const mine = generation + 1;
      return start().catch((e: unknown) => {
        if (generation !== mine) return;
        generation++;
        ended();
        void dash.link()?.uncatch()?.catch(() => {});
        throw e;
      });
    });

  onCleanup(() => {
    generation++;
    if (streaming()) void dash.link()?.uncatch()?.catch(() => {});
  });

  const addCustom = () => {
    const c = cls();
    const wildcard = anyId() === 'any' || c === CatchClass.Bus || c === CatchClass.Any;
    const d = isValueClass(c) ? Direction.Both : (Number(dir()) as Direction);
    const f: CatchFilter = isInputClass(c)
      ? wildcard
        ? { ...filterWatchClass(c as CatchClass), dir: d }
        : { ...filterWatch(c as CatchClass, isNamedClass(c) ? padId() : id()), dir: d }
      : wildcard
        ? { ...filterTrafficClass(c as CatchClass, capture()), dir: d }
        : { ...filterTraffic(c as CatchClass, id(), capture()), dir: d };
    setCustom((prev) => (prev.some((p) => sameFilter(p, f)) ? prev : [...prev, f]));
  };

  const describe = (f: CatchFilter): string => {
    const name = CLASS_NAMES[f.cls] ?? `class ${f.cls}`;
    const named = isNamedClass(f.cls);
    const one = named ? pad.name(f.cls, f.id) : `0x${f.id.toString(16)}`;
    const where = f.id === CATCH_ID_ANY ? 'any' : one;
    const press = f.dir === Direction.Positive;
    const [up, down] = f.cls === KEY_LIGHT ? [' on', ' off'] : named ? [' press', ' release'] : [' in/press', ' out/release'];
    const edge = press ? up : down;
    const d = f.dir === Direction.Both ? '' : edge;
    const cap = isInputClass(f.cls) || f.capture === 0 ? '' : ` first ${f.capture}B`;
    return `${name} ${where}${d}${cap}`;
  };

  const events = () => dash.inputEvents();
  const live = createPadLive(events, () => dash.inputEventsAdded());
  createEffect(
    on(pad.attached, (now, was) => {
      if (was && !now) live.padGone();
    }),
  );
  createEffect(
    on(() => dash.health()?.cloneConfigured === true, (now, was) => {
      if (was && !now) live.reset();
    }),
  );

  // A refusal shows only as absence from the returned table. Only a full table raises a flag; an
  // unknown class, a bad direction and a real id on a wildcard class get no reply.
  const refused = createMemo(() => {
    const table = accepted();
    if (!table || !streaming()) return [];
    return active().filter((f) => !table.some((e) => sameFilter(e, f)));
  });

  // The box clears the table after 1 s without a control frame, and on Clear everything.
  let sawOn = false;
  createEffect(
    on(
      dash.clears,
      () => {
        generation++;
        sawOn = false;
        ended();
      },
      { defer: true },
    ),
  );
  createEffect(() => {
    const on = dash.health()?.catchOn;
    if (on === true) {
      sawOn = true;
      return;
    }
    if (on === false && sawOn) {
      sawOn = false;
      if (streaming()) {
        ended();
        setDroppedByBox(true);
      }
    }
  });

  const entryDrops = createMemo(() =>
    (catchState()?.entries ?? []).reduce((n, e) => n + e.dropped, 0),
  );

  // One baseline per clock domain: its smallest stamp since Watch, because the box drains four priority
  // queues and events arrive out of tap order. Events leaving the top of the log don't move a baseline.
  const baseline = createMemo(
    (prev: { at: Record<number, number>; moved: number }) => {
      const list = events();
      if (!list.length) return { at: {}, moved: prev.moved };
      const at = { ...prev.at };
      let moved = prev.moved;
      for (const e of list) {
        const { clk: d, tsUs: t } = eventStamp(e);
        if (at[d] === undefined) at[d] = t;
        else if (t < at[d]) {
          at[d] = t;
          moved++;
        }
      }
      return { at, moved };
    },
    { at: {}, moved: 0 },
  );

  // Each line is formatted once and keeps its text. A baseline that moves back reformats every line and
  // redraws the log.
  const moved = createMemo(() => baseline().moved);
  // Where the clipboard is refused, the log's text is selected for the reader to copy.
  const [copied, setCopied] = createSignal(false);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(copiedTimer));
  const copyLog = () => {
    const pick = () => getSelection()?.selectAllChildren(document.querySelector('#catch-events .lg')!);
    if (!navigator.clipboard) return pick();
    navigator.clipboard.writeText(logText(logRows())).then(() => {
      setCopied(true);
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => setCopied(false), 1200);
    }, pick);
  };
  let linesAt = -1;
  let lines = new WeakMap<InputEventEntry, string[]>();
  const logRows = (): string[][] => {
    const { at, moved: m } = baseline();
    if (m !== linesAt) {
      linesAt = m;
      lines = new WeakMap();
    }
    return events().map((e) => {
      let line = lines.get(e);
      if (!line) {
        const { clk: d, tsUs: t } = eventStamp(e);
        const rel = at[d] === undefined ? 0 : (t - at[d]) / 1000;
        line = [`#${e.seq}`, `${d === ClockDomain.Device ? 'D' : 'H'}+${rel.toFixed(3)}ms`, eventBody(e, pad.kind())];
        lines.set(e, line);
      }
      return line;
    });
  };

  // Null before a snapshot arrives. An input watched on one edge is left out, as nothing says when it changes back.
  const held = createMemo((): string[] | null => {
    const both = (c: number, id: number) =>
      covers(active(), c, id, Direction.Positive) && covers(active(), c, id, Direction.Negative);
    const shown = [INJ_BTN, INJ_KEY, INJ_MEDIA, PAD_BTN].filter(
      (c) => live.held(c) && active().some((f) => covers([f], c, f.id) && both(c, f.id)),
    );
    if (!shown.length) return null;
    return shown.flatMap((c) => live.held(c)!.filter((id) => both(c, id)).map((id) => usageName(c, id, pad.kind())));
  });

  const kindCounts = createMemo(() => {
    const seen = new Map<string, number>();
    for (const e of events()) seen.set(kindOf(e), (seen.get(kindOf(e)) ?? 0) + 1);
    const kinds = [
      ...(pad.offersMouse() ? ['Motion', 'Buttons'] : []),
      ...(pad.offersKeyboard() ? ['Keys', 'Media'] : []),
      ...(pad.ids(PAD_BTN).length ? ['Pad buttons'] : []),
      ...(pad.cloned() ? ['Pad values'] : []),
      ...(pad.ids(PAD_OUT).length ? ['Game output'] : []),
      ...(pad.ids(KEY_LIGHT).length ? ['Keyboard lights'] : []),
      'Traffic',
    ];
    return kinds.map((name) => ({ name, n: seen.get(name) ?? 0 }));
  });

  const clockLine = createMemo(() => {
    const c = catchState()?.clock;
    if (!c || c.ageMs === null) return null;
    return `The mouse-side chip's clock leads the main chip's by ${ms(c.offsetUs)} ms, +/- ${ms(c.delayUs)} ms, measured ${c.ageMs} ms ago.`;
  });

  return (
    <Show when={dash.status() === 'connected'}>
      <Panels>
        <Stack>
          <Panel id="input-catch" title="Watch">
            <div class="labelled">
              <span class="field-l">Mode</span>
              <Segmented
                name="catch-mode"
                label="Mode"
                value={mode()}
                onChange={setMode}
                disabled={streaming()}
                options={[
                  { value: 'preset', label: 'Presets' },
                  { value: 'custom', label: 'Custom' },
                ]}
              />
            </div>

            <Show when={mode() === 'preset'}>
              <div class="labelled">
                <span class="field-l">Preset</span>
                <Select
                  label="Preset"
                  value={presetNow()}
                  onChange={setPreset}
                  disabled={streaming()}
                  options={presets()}
                />
              </div>
            </Show>

            <Show when={mode() === 'custom'}>
              <div class="labelled">
                <span class="field-l">Class</span>
                <Select
                  label="Class"
                  value={String(cls())}
                  onChange={(v) => setCls(Number(v))}
                  options={classOptions()}
                  filter="Filter by name or id"
                />
              </div>
              <Show when={!isNamedClass(cls())}>
                <p class="mut">The id is {ID_MEANING[cls()] ?? 'class specific'}.</p>
              </Show>
              <Show when={cls() !== CatchClass.Bus && cls() !== CatchClass.Any}>
                <div class="labelled">
                  <span class="field-l">Id</span>
                  <Segmented
                    name="catch-anyid"
                    label="Id"
                    value={anyId()}
                    onChange={setAnyId}
                    options={[
                      { value: 'any', label: 'Every id' },
                      { value: 'one', label: 'One id' },
                    ]}
                  />
                  <Show when={anyId() === 'one'}>
                    <Show
                      when={isNamedClass(cls())}
                      fallback={
                        <div class="fw-s">
                          <NumberInput label="Id" value={id()} min={0} max={65534} precision={0} onChange={(v) => setId(v ?? 0)} />
                        </div>
                      }
                    >
                      <Select
                        label="Control"
                        value={String(padId())}
                        onChange={(v) => setPadPick(Number(v))}
                        options={pad.table(cls()).map((u) => ({ value: String(u.id), label: u.name }))}
                      />
                    </Show>
                  </Show>
                </div>
              </Show>
              <Show when={!isValueClass(cls())}>
                <div class="labelled">
                  <span class="field-l">Direction</span>
                  <Segmented
                    name="catch-dir"
                    label="Direction"
                    value={dir()}
                    onChange={setDir}
                    options={[
                      { value: String(Direction.Both), label: 'Both' },
                      { value: String(Direction.Positive), label: cls() === KEY_LIGHT ? 'On' : isInputClass(cls()) ? 'Press' : 'In' },
                      { value: String(Direction.Negative), label: cls() === KEY_LIGHT ? 'Off' : isInputClass(cls()) ? 'Release' : 'Out' },
                    ]}
                  />
                </div>
              </Show>
              <Show when={!isInputClass(cls())}>
                <div class="labelled">
                  <span class="field-l">Capture</span>
                  <div class="fw-s">
                    <NumberInput
                      label="Bytes (0 = all)"
                      value={capture()}
                      min={0}
                      max={255}
                      precision={0}
                      onChange={(v) => setCapture(v ?? 0)}
                    />
                  </div>
                </div>
              </Show>
              <div class="acts">
                <Button variant="secondary" disabled={streaming()} onClick={addCustom}>
                  Add
                </Button>
                <Button variant="subtle" disabled={streaming()} onClick={() => setCustom([])}>
                  Clear
                </Button>
              </div>
              <p class="sublabel">
                Table ({custom().length}/{CATCH_TABLE_MAX})
              </p>
              <Show when={custom().length > 0} fallback={<p class="mut">No entries.</p>}>
                <div class="chips">
                  <For each={custom()}>
                    {(f) => (
                      <Chip
                        variant="info"
                        onRemove={
                          streaming()
                            ? undefined
                            : () => setCustom((prev) => prev.filter((p) => !sameFilter(p, f)))
                        }
                      >
                        {describe(f)}
                      </Chip>
                    )}
                  </For>
                </div>
              </Show>
            </Show>

            <div class="acts">
              <Show
                when={!streaming()}
                fallback={
                  <Button variant="secondary" onClick={() => cmd.run(stop)}>
                    Stop
                  </Button>
                }
              >
                <Button
                  variant="primary"
                  disabled={chosen().length === 0 || cmd.busy()}
                  onClick={watch}
                >
                  Watch
                </Button>
              </Show>
            </div>

            <Show when={cmd.error()}>
              {(msg) => (
                <div class="callout callout--danger" role="alert">
                  {msg()}
                </div>
              )}
            </Show>

            <Show when={droppedByBox()}>
              <div class="callout callout--warning">
                The box cleared the subscription because this page sent nothing for 1 s (a background tab can
                cause this). Press Watch to restart.
              </div>
            </Show>

            <Show when={streaming() && refused().length > 0}>
              <div class="callout callout--warning">
                The box refused {refused().length}/{active().length} {active().length === 1 ? 'entry' : 'entries'}:{' '}
                {refused().map(describe).join(', ')}.{' '}
                <Show
                  when={catchState()?.tableFull}
                  fallback={<>This firmware doesn't know {refused().length === 1 ? 'that address' : 'those addresses'}.</>}
                >
                  The {CATCH_TABLE_MAX}-entry table is full.
                </Show>
              </div>
            </Show>
          </Panel>

          <Show when={streaming() && pad.cloned()}>
            <PadValues pad={pad} values={live.values()} watches={(c, i) => covers(active(), c, i)} />
          </Show>

          <Show when={streaming() && held()}>
            <Panel id="catch-held" title="Held inputs" transient>
              <Show when={held()!.length > 0} fallback={<p class="mut" data-search-skip>Nothing held.</p>}>
                <div class="chips">
                  <Index each={held()!}>{(name) => <Chip variant="warning">{name()}</Chip>}</Index>
                </div>
              </Show>
            </Panel>
          </Show>

          <Show when={streaming() && pad.cloned()}>
            <PadOutput pad={pad} values={live.values()} watches={(c, i) => covers(active(), c, i)} />
          </Show>
          <Show when={streaming()}>
            <LitLights pad={pad} values={live.values()} watches={(c, i, d) => covers(active(), c, i, d)} />
          </Show>

          <Show when={streaming() || events().length > 0}>
            <Panel id="catch-kinds" title="Events by kind" transient>
              <div class="chips">
                <Index each={kindCounts()}>
                  {(k) => (
                    <Chip variant={k().n > 0 ? 'info' : 'neutral'}>
                      {k().name} {k().n}
                    </Chip>
                  )}
                </Index>
              </div>
            </Panel>
          </Show>
        </Stack>

        <Stack>
          <Panel id="catch-events" title="Recent events">
            {/* No log box until there is something to hold in it. */}
            <Show when={streaming() || events().length > 0} fallback={<p class="mut" data-search-skip>Not watching.</p>}>
              <div class="acts">
                <Button variant="secondary" disabled={events().length === 0} onClick={copyLog}>
                  {copied() ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <LogBox
                rows={logRows}
                added={dash.inputEventsAdded}
                version={moved}
                empty={pad.offersMouse() || pad.offersKeyboard() ? 'Move, click, or type...' : 'Press a button or move a stick...'}
                label="Recent events"
                cols="5ch 13ch minmax(0,1fr)"
              />
              <Show when={streaming()}>
                <p class="mut">
                  {events().length} received, {catchState()?.dropped ?? 0} dropped by the box, {entryDrops()}{' '}
                  charged to entries
                </p>
              </Show>
              <p class="mut">H is the mouse-side chip's clock, D the main chip's.</p>
              <Show when={events().some((e) => e.ev.kind === 'traffic' && trafficRuleActed(e.ev.traffic))}>
                <p class="mut">RULE marks a packet a rewrite rule changed, dropped, answered or refused.</p>
              </Show>
            </Show>
          </Panel>

          <Show when={clockLine()}>
            <Panel id="catch-clock" title="Clock" transient>
              <p class="mut">{clockLine()}</p>
            </Panel>
          </Show>
        </Stack>
      </Panels>
    </Show>
  );
};

export default DeviceEventCatch;
