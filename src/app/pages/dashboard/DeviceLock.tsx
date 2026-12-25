// Lock and Unlock are 0% and 100% on one signed scale; a negative scale reverses. A switch is down or up, so it
// has no scale, bearing or reversal to offer. The box stores any direction, and this page offers those that act.

import { Index, Show, createMemo, createSignal } from 'solid-js';
import { A } from '@solidjs/router';
import { Button } from '../../../components/inputs/Button';
import { Chip } from '../../../components/display/Chip';
import { Range } from '../../shell/Range';
import {
  type LockTarget,
  Direction,
  LOCK_ID_ALL,
  LOCK_SCALE_BLOCK,
  LOCK_SCALE_MAX,
  LOCK_SCALE_MIN,
  LOCK_SCALE_PASS,
  LockAxis,
  LockClass,
  PAD_OUT,
  PAD_TOUCH,
  PadKind,
  isPadHaptic,
  isRelativeDirection,
  isWeighed,
} from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { createCommand } from './action';
import { controlName, edgeNames } from './controls';
import { displayName } from './hex';
import { createPad, valueSpan } from './pads';
import { UsagePicker, offered, type PickerClass, type UsageValue } from './UsagePicker';
import { Panel, Panels } from '../../shell/Panel';
import { Select } from '../../shell/Select';

const BLANKET_NAMES: Record<number, string> = {
  [LockClass.Button]: 'buttons',
  [LockClass.Key]: 'keys',
  [LockClass.Media]: 'media keys',
  [LockClass.Axis]: 'axes',
};

const words = (t: LockTarget): [string, string] => (isWeighed(t) ? ['Positive', 'Negative'] : edgeNames(t.cls));

const dirName = (t: LockTarget, d: Direction): string => {
  if (d === Direction.Both) return '';
  if (d === Direction.With) return 'with injection';
  if (d === Direction.Against) return 'against injection';
  return words(t)[d === Direction.Positive ? 0 : 1].toLowerCase();
};

const targetName = (cls: number, id: number, pad: PadKind): string => {
  if (id === LOCK_ID_ALL) return `all ${BLANKET_NAMES[cls] ?? 'inputs'}`;
  return controlName(cls, id, pad);
};

// A trigger, a motor or a light only goes up from rest, so Both covers it.
const hasSides = ({ cls, id }: UsageValue): boolean => cls === PAD_TOUCH || isPadHaptic(cls, id) || valueSpan(cls, id).min < 0;
const hasBearing = ({ cls }: UsageValue): boolean => cls !== PAD_OUT && cls !== PAD_TOUCH;

// `of` is each control the target covers.
const directionsOf = (t: LockTarget, of: UsageValue[]): { value: string; label: string }[] => {
  const [up, down] = words(t);
  return [
    { value: String(Direction.Both), label: 'Both' },
    ...(!isWeighed(t) || of.some(hasSides)
      ? [
          { value: String(Direction.Positive), label: up },
          { value: String(Direction.Negative), label: down },
        ]
      : []),
    ...(isWeighed(t) && of.some(hasBearing)
      ? [
          { value: String(Direction.With), label: 'With injection' },
          { value: String(Direction.Against), label: 'Against injection' },
        ]
      : []),
  ];
};

const DeviceLock = () => {
  const dash = useDashboard();
  const [picked, setPicked] = createSignal<UsageValue>({ cls: LockClass.Axis, id: LockAxis.X });
  const [direction, setDirection] = createSignal(String(Direction.Both));
  const [typed, setTyped] = createSignal(LOCK_SCALE_PASS);
  const locks = dash.poll('locks');
  const cmd = createCommand(() => dash.refreshPoll('locks'));

  const pad = createPad(dash.poll('caps'), dash.health);
  const classes = (): PickerClass[] => pad.controls('axes').map((c) => ({ ...c, blanket: LOCK_ID_ALL }));
  const target = (): LockTarget => offered(classes(), picked()) as LockTarget;
  const covered = (): UsageValue[] => {
    const { cls, id } = target();
    return id === LOCK_ID_ALL ? (classes().find((c) => c.value === cls)?.table ?? []).map((u) => ({ cls, id: u.id })) : [{ cls, id }];
  };
  const directions = () => directionsOf(target(), covered());
  // What only goes up from rest has nothing to reverse to.
  const lowest = () => (covered().some(hasSides) ? LOCK_SCALE_MIN : 0);
  const scale = () => Math.max(lowest(), typed());
  const weighed = () => isWeighed(target());

  // The last target may have taken a direction that this one doesn't.
  const dir = (): Direction =>
    directions().some((o) => o.value === direction()) ? (Number(direction()) as Direction) : Direction.Both;

  const applyScale = (scale: number) => cmd.run(() => dash.link()!.scale(target(), dir(), scale));

  // One chip per entry the box reports, whoever set it.
  const active = createMemo(() =>
    (locks()?.entries ?? []).map((e) => {
      const dn = dirName(e, e.direction);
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

  // What the percentage is of.
  const native = () => {
    if (target().cls === LockClass.Axis) return 'native motion';
    return target().cls === PAD_OUT ? 'what the game sends' : 'the native value';
  };

  return (
    <Show when={dash.status() === 'connected'}>
      <Panels>
        <Panel id="input-locks" title="Lock">
          <Show when={classes().length > 0} fallback={<p class="mut">Nothing cloned to lock.</p>}>
            <UsagePicker
              classes={classes()}
              name="lock-target"
              value={target()}
              onChange={setPicked}
              usageLabel="Input"
            />

            <Show when={directions().length > 1}>
              <div class="labelled">
                <span class="field-l">Direction</span>
                <Select label="Direction" value={String(dir())} onChange={setDirection} options={directions()} />
              </div>
            </Show>

            <Show when={weighed()}>
              <div class="labelled">
                <span class="field-l">Keep</span>
                <Range
                  label="Keep"
                  value={scale()}
                  min={lowest()}
                  max={LOCK_SCALE_MAX}
                  step={5}
                  zero={0}
                  format={(v) => `${v}%`}
                  onChange={setTyped}
                />
              </div>
              <p class="mut">
                {scale() < 0 ? `Reverse ${native()}, keeping ${-scale()}%` : `Keep ${scale()}% of ${native()}`}
              </p>
            </Show>

            <Show when={weighed() && isRelativeDirection(dir())}>
              <p class="mut">
                With and against follow the <A href="/native/commands/lock#bearing">bearing</A>: the injected
                direction on that {target().cls === LockClass.Axis ? 'axis' : 'control'}.
              </p>
            </Show>

            <div class="acts">
              <Show when={weighed()}>
                <Button variant="primary" disabled={cmd.busy()} onClick={() => applyScale(scale())}>
                  Apply <span data-search-skip>{scale()}%</span>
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
