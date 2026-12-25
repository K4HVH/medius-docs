// Gives one native control to another before the clone emits the report. Weighing belongs to the lock card.

import { Index, Show, createMemo, createSignal } from 'solid-js';
import { Button } from '../../../components/inputs/Button';
import { Chip } from '../../../components/display/Chip';
import { NumberInput } from '../../../components/inputs/NumberInput';
import {
  type Transform,
  INJ_AXIS,
  LockAxis,
  PAD_AXIS,
  type PadKind,
  TF_UNIT,
  TRANSFORM_MAX_ENTRIES,
  TransformOp,
  controlKind,
  isPadHaptic,
  isPadTrigger,
  sameTransform,
  transformUse,
} from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { createCommand } from './action';
import { controlName } from './controls';
import { displayName } from './hex';
import { createPad, firstLevel, lowest, pastText, spanDigits, unitLabel, valueSpan, valueText } from './pads';
import { UsagePicker, offered, type PickerClass, type UsageValue } from './UsagePicker';
import { Panel, Panels } from '../../shell/Panel';
import { Segmented } from '../../shell/Segmented';

const OPS = [
  { value: String(TransformOp.Swap), label: 'Swap' },
  { value: String(TransformOp.Remap), label: 'Remap' },
  { value: String(TransformOp.Copy), label: 'Copy' },
];

// Of a switch and another control, the other: a level and a held value are in its units.
const numbered = (a: UsageValue, b: UsageValue): UsageValue => (controlKind(a.cls, a.id) === 'switch' ? b : a);

// The shortest figure that gives the factor the box holds, which is the one typed.
const factorText = (amount: number): string => {
  let digits = 1;
  while (Math.round(Number((amount / TF_UNIT).toPrecision(digits)) * TF_UNIT) !== amount) digits++;
  return String(Number((amount / TF_UNIT).toPrecision(digits)));
};

const describe = (t: Transform, pad: PadKind): string => {
  const src = controlName(t.sclass, t.sid, pad);
  const dst = controlName(t.dclass, t.did, pad);
  const use = transformUse(t);
  const { cls, id } = numbered({ cls: t.sclass, id: t.sid }, { cls: t.dclass, id: t.did });
  const past = use?.level === 'value' ? ` ${pastText(cls, id, t.level)}` : '';
  const each = use?.level === 'counts' ? ` every ${valueText(cls, id, t.level)}` : '';
  const factor = use?.amount === 'factor' && t.amount !== TF_UNIT ? ` ×${factorText(t.amount)}` : '';
  const at = use?.amount === 'value' ? ` at ${valueText(cls, id, t.amount)}` : use?.amount === 'rate' ? ` at ${t.amount} counts/s` : '';
  if (t.op === TransformOp.Swap) return `Swap ${src} and ${dst}${past}${factor}${at}${each}`;
  return displayName(`${t.op === TransformOp.Copy ? 'copy ' : ''}${src}${past} to ${dst}${factor}${at}${each}`);
};

// Counts a second that match a full stick or trigger.
const FULL_SPEED = 2000;
const top = ({ cls, id }: UsageValue): number => {
  const span = valueSpan(cls, id);
  return cls === INJ_AXIS ? FULL_SPEED : span.raw(span.max);
};

const DeviceTransform = () => {
  const dash = useDashboard();
  const caps = dash.poll('caps');
  const [pickedOp, setOp] = createSignal(String(TransformOp.Swap));
  const [pickedSource, setPickedSource] = createSignal<UsageValue>({ cls: INJ_AXIS, id: LockAxis.X });
  const [pickedDest, setDest] = createSignal<UsageValue>({ cls: INJ_AXIS, id: LockAxis.Y });
  const table = dash.poll('transforms');
  const cmd = createCommand(() => dash.refreshPoll('transforms'));
  const pad = createPad(caps, dash.health);

  // Every control the device has: the box refuses any other with no reply.
  const all = createMemo(() => pad.controls('axes'));
  const only = (takes: (cls: number, id: number) => boolean): PickerClass[] =>
    all()
      .map((c) => ({ ...c, table: c.table.filter((u) => takes(c.value, u.id)) }))
      .filter((c) => c.table.length > 0);
  // A haptic plays the game's audio, so nothing can be given to one.
  const settable = createMemo(() => only((cls, id) => !isPadHaptic(cls, id)));
  const enough = () => settable().reduce((n, c) => n + c.table.length, 0) > 1;

  const op = (): TransformOp => Number(pickedOp()) as TransformOp;
  const swapping = () => op() === TransformOp.Swap;

  const sourceClasses = (): PickerClass[] => (!enough() ? [] : swapping() ? settable() : all());
  const source = createMemo(() => offered(sourceClasses(), pickedSource()));
  const destClasses = createMemo(() => {
    const s = source();
    return only((cls, id) => !(cls === s.cls && id === s.id) && !isPadHaptic(cls, id));
  });
  // The first target offered: Y for X, the same axis of the other stick, or the other trigger.
  const counterpart = ({ cls, id }: UsageValue): UsageValue => {
    if (cls === INJ_AXIS) return { cls, id: id === LockAxis.X ? LockAxis.Y : LockAxis.X };
    if (cls === PAD_AXIS) return { cls, id: isPadTrigger(cls, id) ? id ^ 1 : id ^ 2 };
    return { cls, id: 0 };
  };
  const dest = createMemo((): UsageValue => {
    const classes = destClasses();
    const last = pickedDest();
    return offered(classes, offered(classes, last) === last ? last : counterpart(source()));
  });

  const ends = () => ({ op: op(), sclass: source().cls, sid: source().id, dclass: dest().cls, did: dest().id });
  const use = () => transformUse(ends());
  const pair = () => `${op()}:${source().cls}:${source().id}>${dest().cls}:${dest().id}`;
  const number = () => numbered(source(), dest());
  const span = () => valueSpan(number().cls, number().id);
  // A factor starts where a full source gives a full destination. A swap of two alike has one factor for both ways.
  const firstAmount = () => {
    if (use()?.amount === 'value') return span().max;
    if (use()?.amount === 'rate') return number().id >= LockAxis.Wheel ? 20 : 400;
    if (swapping() && controlKind(source().cls, source().id) === controlKind(dest().cls, dest().id)) return 1;
    return Number((top(dest()) / top(source())).toPrecision(2));
  };
  const startLevel = () => (use()?.level === 'counts' ? 40 : firstLevel(number().cls, number().id));
  // Typed figures by pair; an untouched pair keeps its starting ones.
  const [typed, setTyped] = createSignal<Record<string, { level?: number; amount?: number }>>({});
  const level = () => typed()[pair()]?.level ?? startLevel();
  const amount = () => typed()[pair()]?.amount ?? firstAmount();
  const type = (part: { level?: number; amount?: number }) =>
    setTyped((was) => ({ ...was, [pair()]: { ...was[pair()], ...part } }));
  const amountField = () => {
    if (use()?.amount === 'value') {
      const s = span();
      return { label: unitLabel('Value', s), min: lowest(s), max: s.typed, digits: spanDigits(s) };
    }
    if (use()?.amount === 'rate') return { label: 'Counts per second', min: -1_000_000, max: 1_000_000, digits: 0 };
    return { label: 'Factor', min: -32767, max: 32767, digits: 6 };
  };

  const build = (): Transform => {
    const u = use();
    const raw = u?.amount === 'factor' ? Math.round(amount() * TF_UNIT) : u?.amount === 'value' ? span().raw(amount()) : amount();
    return { ...ends(), level: u?.level ? span().raw(level()) : 0, amount: u?.amount ? raw : 0 };
  };

  // The box sends no reply when it drops a transform with a level or amount of 0, so refuse it here.
  const apply = () =>
    cmd.run(async () => {
      const t = build();
      if (use()?.level && t.level === 0) throw new Error("The level can't be 0.");
      if (use()?.amount && t.amount === 0) throw new Error(`${amountField().label.replace(/ \(.*/, '')} can't be 0.`);
      await dash.link()!.setTransform(t);
    });
  const remove = (t: Transform) => cmd.run(() => dash.link()!.removeTransform(t));
  const clearAll = () => cmd.run(() => dash.link()!.clearTransforms());

  const active = createMemo(() => table()?.entries ?? []);
  const full = createMemo(() => table()?.tableFull ?? false);
  const replacing = () => enough() && active().some((t) => sameTransform(t, build()));

  return (
    <Show when={dash.status() === 'connected'}>
      <Panels>
        <Panel id="transform" title="Transform">
          <Show when={enough()} fallback={<p class="mut">{all().length ? 'A transform needs two controls.' : 'Nothing cloned to transform.'}</p>}>
            <div class="labelled">
              <span class="field-l">Operation</span>
              <Segmented name="transform-op" label="Operation" value={pickedOp()} onChange={setOp} options={OPS} />
            </div>

            <UsagePicker
              classes={sourceClasses()}
              name="transform-source"
              value={source()}
              onChange={setPickedSource}
              row
              classLabel="From"
              usageLabel="Control"
            />
            <UsagePicker
              classes={destClasses()}
              name="transform-dest"
              value={dest()}
              onChange={setDest}
              row
              classLabel={swapping() ? 'With' : 'To'}
              usageLabel="Control"
            />
            <Show when={use()?.level || use()?.amount}>
              <div class="fields">
                <Show when={use()?.level}>
                  <div class="fw-s">
                    <NumberInput
                      name="transform-level"
                      label={use()?.level === 'counts' ? 'Counts per press' : unitLabel('Level', span())}
                      value={level()}
                      min={lowest(span())}
                      max={span().typed}
                      precision={spanDigits(span())}
                      onChange={(v) => type({ level: v })}
                    />
                  </div>
                </Show>
                <Show when={use()?.amount}>
                  <div class="fw-s">
                    <NumberInput
                      name="transform-amount"
                      label={amountField().label}
                      value={amount()}
                      min={amountField().min}
                      max={amountField().max}
                      step={use()?.amount === 'factor' ? 0.1 : 1}
                      precision={amountField().digits}
                      onChange={(v) => type({ amount: v })}
                    />
                  </div>
                </Show>
              </div>
            </Show>

            <div class="acts">
              <Button variant="primary" disabled={cmd.busy()} onClick={apply}>
                {replacing() ? 'Replace' : 'Apply'}
              </Button>
            </div>
          </Show>

          <Show when={full()}>
            <div class="callout callout--warning">
              The {TRANSFORM_MAX_ENTRIES}-entry table is full. Remove an entry first.
            </div>
          </Show>
          <Show when={cmd.error()}>
            <div class="callout callout--danger" role="alert">
              {cmd.error()}
            </div>
          </Show>
        </Panel>

        <Panel
          id="active-transforms"
          title="Active"
          aside={
            <div class="pr" style={{ visibility: active().length > 0 ? 'visible' : 'hidden' }}>
              <span class="caps">
                {active().length}/{TRANSFORM_MAX_ENTRIES}
              </span>
              <Button variant="subtle" disabled={cmd.busy()} onClick={clearAll}>
                Clear all
              </Button>
            </div>
          }
        >
          <Show when={active().length > 0} fallback={<p class="mut" data-search-skip>None.</p>}>
            <div class="chips">
              <Index each={active()}>
                {(t) => (
                  <Chip variant="info" onRemove={() => remove(t())}>
                    {describe(t(), pad.kind())}
                  </Chip>
                )}
              </Index>
            </div>
          </Show>
        </Panel>
      </Panels>
    </Show>
  );
};

export default DeviceTransform;
