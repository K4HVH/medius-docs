// Lock and Unlock are 0% and 100% on one signed scale; a negative scale inverts an axis. With, against
// and reversal are offered where the box takes them: a one-bit input has no bearing and nothing to reverse.

import { Index, Show, createMemo, createSignal } from 'solid-js';
import { A } from '@solidjs/router';
import { Button } from '../../../components/inputs/Button';
import { Chip } from '../../../components/display/Chip';
import { Range } from '../../shell/Range';
import {
  type LockEntry,
  Direction,
  KEYS,
  LOCK_ID_ALL,
  LOCK_SCALE_BLOCK,
  LOCK_SCALE_MAX,
  LOCK_SCALE_PASS,
  LockAxis,
  LockClass,
  MEDIA,
  PAD_AXIS,
  PAD_BTN,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  PadKind,
  isPadClass,
  isRelativeDirection,
  lockRule,
} from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { createCommand } from './action';
import { AXES, controlName } from './controls';
import { displayName } from './hex';
import { createPad } from './pads';
import { UsagePicker, offered, type PickerClass, type UsageValue } from './UsagePicker';
import { Panel, Panels } from '../../shell/Panel';
import { Select } from '../../shell/Select';

const BLANKET_NAMES: Record<number, string> = {
  [LockClass.Button]: 'buttons',
  [LockClass.Key]: 'keys',
  [LockClass.Media]: 'media keys',
  [LockClass.Axis]: 'axes',
};

// A one-bit input is locked or not; everything else keeps a percentage.
const isWeighed = (cls: number): boolean =>
  cls === LockClass.Axis || cls === PAD_AXIS || cls === PAD_MOTION || cls === PAD_OUT;

// An axis locks by sign, a button or key by edge. Both gets no direction word, and neither does media
// (the box suppresses media whole and reports it at Both).
const dirName = (cls: number, d: Direction): string => {
  if (cls === LockClass.Media || d === Direction.Both) return '';
  if (d === Direction.With) return 'with injection';
  if (d === Direction.Against) return 'against injection';
  if (isWeighed(cls)) return d === Direction.Positive ? 'positive' : 'negative';
  return d === Direction.Positive ? 'press' : 'release';
};

const targetName = (cls: number, id: number, pad: PadKind): string => {
  if (id === LOCK_ID_ALL) return `all ${BLANKET_NAMES[cls] ?? 'inputs'}`;
  return controlName(cls, id, pad);
};

// A pad's lock comes back as one entry per side. Two sides at one scale are one lock, and so is the only
// side a trigger, a motor or a haptic actuator has.
function bothSides(entries: LockEntry[]): LockEntry[] {
  const side = (e: LockEntry, d: Direction) =>
    entries.find((x) => x.cls === e.cls && x.id === e.id && x.direction === d && x.scale === e.scale);
  return entries.flatMap((e) => {
    if (!isPadClass(e.cls) || isRelativeDirection(e.direction)) return [e];
    const twoSided = lockRule(e)?.directions.includes(Direction.Negative);
    if (twoSided && !(side(e, Direction.Positive) && side(e, Direction.Negative))) return [e];
    return e.direction === Direction.Negative ? [] : [{ ...e, direction: Direction.Both }];
  });
}

const DIRECTIONS = [
  { value: String(Direction.Both), label: 'Both' },
  { value: String(Direction.Positive), label: 'Positive', edge: 'Press' },
  { value: String(Direction.Negative), label: 'Negative', edge: 'Release' },
  { value: String(Direction.With), label: 'With injection' },
  { value: String(Direction.Against), label: 'Against injection' },
];

const DeviceLock = () => {
  const dash = useDashboard();
  const [picked, setPicked] = createSignal<UsageValue>({ cls: LockClass.Axis, id: LockAxis.X });
  const [direction, setDirection] = createSignal(String(Direction.Both));
  const [scale, setScale] = createSignal(LOCK_SCALE_PASS);
  const locks = dash.poll('locks');
  const cmd = createCommand(() => dash.refreshPoll('locks'));

  const pad = createPad(dash.poll('caps'), dash.health);
  const classes = (): PickerClass[] => [
    ...(pad.offersMouse()
      ? [
          { value: LockClass.Axis, label: 'Axis', table: AXES, blanket: LOCK_ID_ALL, blanketLabel: 'Every axis', hideId: true },
          { value: LockClass.Button, label: 'Button', table: pad.buttons(), blanket: LOCK_ID_ALL, blanketLabel: 'Every button' },
        ]
      : []),
    ...(pad.offersKeyboard()
      ? [
          { value: LockClass.Key, label: 'Key', table: KEYS, blanket: LOCK_ID_ALL, blanketLabel: 'Every key' },
          { value: LockClass.Media, label: 'Media', table: MEDIA, blanket: LOCK_ID_ALL, blanketLabel: 'Every media key' },
        ]
      : []),
    ...pad
      .classes([PAD_AXIS, PAD_BTN, PAD_MOTION, PAD_TOUCH, PAD_OUT])
      .map((c) => ({ ...c, blanket: LOCK_ID_ALL, table: c.table.filter((u) => lockRule({ cls: c.value, id: u.id })) }))
      .filter((c) => c.table.length > 0),
  ];
  const target = () => offered(classes(), picked());
  const rule = () => lockRule({ cls: target().cls as LockClass, id: target().id })!;

  // The last target may have taken a direction, or a reversal, that this one doesn't.
  const dir = (): Direction => {
    const d = Number(direction()) as Direction;
    return directions().some((o) => o.value === String(d)) ? d : Direction.Both;
  };
  const keep = () => Math.max(rule().min, scale());

  // One frame per axis: the box expands a wildcard into the same per-axis entries anyway, and older
  // firmware drops the axis wildcard.
  const targets = (): { cls: LockClass; id: number }[] => {
    const t = target();
    if (t.cls === LockClass.Axis && t.id === LOCK_ID_ALL) {
      return AXES.map((a) => ({ cls: LockClass.Axis, id: a.id }));
    }
    return [{ cls: t.cls as LockClass, id: t.id }];
  };

  const applyScale = (scale: number) =>
    cmd.run(async () => {
      const link = dash.link()!;
      for (const t of targets()) {
        await link.scale(t, dir(), scale);
      }
    });

  // One chip per weighed (target, direction) the box reports, whoever set it. A blanket key lock
  // arrives as one entry per blocked edge.
  const active = createMemo(() =>
    bothSides(locks()?.entries ?? []).map((e) => {
      const dn = dirName(e.cls, e.direction);
      const head = displayName(`${targetName(e.cls, e.id, pad.kind())} ${dn}`.trimEnd());
      return {
        key: `${e.cls}:${e.id}:${e.direction}`,
        text:
          e.scale === LOCK_SCALE_BLOCK
            ? `${head} blocked`
            : e.scale < 0
              ? `${head} reversed at ${-e.scale}%`
              : `${head} at ${e.scale}%`,
        blocked: e.scale === LOCK_SCALE_BLOCK,
      };
    }),
  );

  const weighed = () => isWeighed(target().cls);
  const directions = () => {
    const taken = target().cls === LockClass.Media ? [Direction.Both] : rule().directions;
    return DIRECTIONS.filter((d) => taken.includes(Number(d.value))).map((d) => ({
      value: d.value,
      label: (!weighed() && d.edge) || d.label,
    }));
  };

  // What the percentage is of.
  const native = () => {
    if (target().cls === LockClass.Axis) return 'native motion';
    return target().cls === PAD_OUT ? "the game's level" : 'the native value';
  };

  return (
    <Show when={dash.status() === 'connected'}>
      <Panels>
        <Panel id="input-locks" title="Lock">
          <UsagePicker
            classes={classes()}
            name="lock-target"
            value={target()}
            onChange={setPicked}
            usageLabel="Input"
          />

          <div class="labelled">
            <span class="field-l">Direction</span>
            <Select label="Direction" value={String(dir())} onChange={setDirection} options={directions()} />
          </div>

          <Show when={weighed()}>
            <div class="labelled">
              <span class="field-l">Keep</span>
              <Range
                label="Keep"
                value={keep()}
                min={rule().min}
                max={LOCK_SCALE_MAX}
                step={5}
                zero={rule().min < 0 ? 0 : undefined}
                format={(v) => `${v}%`}
                onChange={setScale}
              />
            </div>
            <p class="mut">
              {keep() < 0 ? `Reverse ${native()}, keeping ${-keep()}%` : `Keep ${keep()}% of ${native()}`}
            </p>
          </Show>

          <Show when={weighed() && isRelativeDirection(dir())}>
            <p class="mut">
              <Show
                when={isPadClass(target().cls)}
                fallback={
                  <>
                    With and against follow the <A href="/native/commands/lock#bearing">bearing</A>: the injected
                    direction on that axis.
                  </>
                }
              >
                With and against follow the sign of the value injected on that control.
              </Show>
            </p>
          </Show>

          <div class="acts">
            <Show when={weighed()}>
              <Button variant="primary" disabled={cmd.busy()} onClick={() => applyScale(keep())}>
                Apply <span data-search-skip>{keep()}%</span>
              </Button>
            </Show>
            <Button
              variant={weighed() ? 'secondary' : 'primary'}
              disabled={cmd.busy()}
              onClick={() => applyScale(LOCK_SCALE_BLOCK)}
            >
              Lock
            </Button>
            <Button variant="secondary" disabled={cmd.busy()} onClick={() => applyScale(LOCK_SCALE_PASS)}>
              Unlock
            </Button>
          </div>
          <Show when={cmd.error()}>
            <div class="callout callout--danger" role="alert">
              {cmd.error()}
            </div>
          </Show>
        </Panel>

        <Panel id="active-locks" title="Active">
          <Show when={active().length > 0} fallback={<p class="mut" data-search-skip>None.</p>}>
            <div class="chips">
              <Index each={active()}>
                {(item) => <Chip variant={item().blocked ? 'warning' : 'info'}>{item().text}</Chip>}
              </Index>
            </div>
          </Show>
        </Panel>
      </Panels>
    </Show>
  );
};

export default DeviceLock;
