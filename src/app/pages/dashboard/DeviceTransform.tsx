// Gives one native control to another before the clone emits the report. Weighing belongs to the lock card.

import { Index, Show, createMemo, createSignal } from 'solid-js';
import { Button } from '../../../components/inputs/Button';
import { Chip } from '../../../components/display/Chip';
import { NumberInput } from '../../../components/inputs/NumberInput';
import {
  type ControlKind,
  type Transform,
  INJ_AXIS,
  INJ_BTN,
  INJ_KEY,
  INJ_MEDIA,
  LockAxis,
  PAD_AXIS,
  type PadKind,
  TF_UNIT,
  TRANSFORM_MAX_ENTRIES,
  TransformOp,
  controlKind,
  isPadTrigger,
  sameTransform,
  transformUse,
} from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { createCommand } from './action';
import { controlName } from './controls';
import { displayName } from './hex';
import { createPad, spanDigits, unitLabel, valueSpan, valueText } from './pads';
import { UsagePicker, offered, type PickerClass, type UsageValue } from './UsagePicker';
import { Panel, Panels } from '../../shell/Panel';
import { Segmented } from '../../shell/Segmented';

const OPS = [
  { op: TransformOp.Swap, label: 'Swap' },
  { op: TransformOp.Remap, label: 'Remap' },
  { op: TransformOp.Copy, label: 'Copy' },
];

const describe = (t: Transform, pad: PadKind): string => {
  const src = controlName(t.sclass, t.sid, pad);
  const dst = controlName(t.dclass, t.did, pad);
  const use = transformUse(t.sclass, t.sid, t.dclass, t.did);
  const level = () => valueText(t.sclass, t.sid, t.level);
  const past = use?.level === 'value' ? ` past ${level()}` : '';
  const each = use?.level === 'counts' ? ` every ${level()}` : '';
  const factor = use?.amount === 'factor' && t.amount !== TF_UNIT ? ` ×${Number((t.amount / TF_UNIT).toFixed(4))}` : '';
  const at =
    use?.amount === 'value' ? ` at ${valueText(t.dclass, t.did, t.amount)}` : use?.amount === 'rate' ? ` at ${t.amount} counts/s` : '';
  if (t.op === TransformOp.Swap) return `Swap ${src} and ${dst}${factor}`;
  return displayName(`${t.op === TransformOp.Copy ? 'copy ' : ''}${src}${past} to ${dst}${factor}${at}${each}`);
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
  const all = createMemo((): PickerClass[] =>
    [
      { value: INJ_AXIS, label: 'Axis', table: pad.declared(INJ_AXIS), hideId: true },
      { value: INJ_BTN, label: 'Button', table: pad.declared(INJ_BTN) },
      { value: INJ_KEY, label: 'Key', table: pad.declared(INJ_KEY) },
      { value: INJ_MEDIA, label: 'Media', table: pad.declared(INJ_MEDIA) },
      ...pad.controls((cls, id) => controlKind(cls, id) !== null),
    ].filter((c) => c.table.length > 0),
  );
  const only = (takes: (cls: number, id: number) => boolean): PickerClass[] =>
    all()
      .map((c) => ({ ...c, table: c.table.filter((u) => takes(c.value, u.id)) }))
      .filter((c) => c.table.length > 0);
  // How many controls of each kind there are: a swap needs two of one.
  const counts = createMemo(() => {
    const n: Record<ControlKind, number> = { switch: 0, value: 0, motion: 0 };
    for (const c of all()) for (const u of c.table) n[controlKind(c.value, u.id)!]++;
    return n;
  });
  const total = () => counts().switch + counts().value + counts().motion;
  const sources = (op: TransformOp): PickerClass[] =>
    op === TransformOp.Swap ? only((cls, id) => counts()[controlKind(cls, id)!] > 1) : total() > 1 ? all() : [];

  const ops = () => OPS.filter((o) => sources(o.op).length > 0).map((o) => ({ value: String(o.op), label: o.label }));
  const op = (): TransformOp => Number((ops().find((o) => o.value === pickedOp()) ?? ops()[0])?.value ?? pickedOp()) as TransformOp;
  const swapping = () => op() === TransformOp.Swap;

  const sourceClasses = createMemo(() => (ops().length ? sources(op()) : []));
  const source = createMemo(() => offered(sourceClasses(), pickedSource()));
  const destClasses = createMemo(() => {
    const s = source();
    return only(
      (cls, id) => !(cls === s.cls && id === s.id) && (!swapping() || controlKind(cls, id) === controlKind(s.cls, s.id)),
    );
  });
  // What a control most likely trades places with: X with Y, a stick's axis with the other stick's, one trigger
  // with the other.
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

  const use = () => transformUse(source().cls, source().id, dest().cls, dest().id);
  const pair = () => `${source().cls}:${source().id}>${dest().cls}:${dest().id}`;
  const kindOf = (u: UsageValue) => controlKind(u.cls, u.id);
  const levelSpan = () => valueSpan(source().cls, source().id);
  const valueUnit = () => valueSpan(dest().cls, dest().id);
  // A full stick or trigger is tens of thousands and a quick mouse thousands of counts a second, so each starts
  // near the other's size.
  const firstAmount = () => {
    if (use()?.amount === 'value') return valueUnit().max;
    if (use()?.amount === 'rate') return dest().id >= LockAxis.Wheel ? 20 : 400;
    if (kindOf(source()) === kindOf(dest())) return 1;
    return kindOf(dest()) === 'motion' ? 0.05 : 10;
  };
  const firstLevel = () => (use()?.level === 'counts' ? 40 : Math.max(1, Math.round(levelSpan().max / 2)));
  // What was typed for each pair; the first figures stand until then.
  const [typed, setTyped] = createSignal<Record<string, { level?: number; amount?: number }>>({});
  const level = () => typed()[pair()]?.level ?? firstLevel();
  const amount = () => typed()[pair()]?.amount ?? firstAmount();
  const type = (part: { level?: number; amount?: number }) =>
    setTyped((was) => ({ ...was, [pair()]: { ...was[pair()], ...part } }));
  const amountField = () => {
    if (use()?.amount === 'value') {
      const s = valueUnit();
      return { label: unitLabel('Value', s), min: s.min < 0 ? -s.typed : 1, max: s.typed, digits: spanDigits(s) };
    }
    if (use()?.amount === 'rate') return { label: 'Counts a second', min: -1_000_000, max: 1_000_000, digits: 0 };
    return { label: 'Factor', min: -32767, max: 32767, digits: 4 };
  };

  const build = (): Transform => {
    const [s, d, u] = [source(), dest(), use()];
    const raw = u?.amount === 'factor' ? Math.round(amount() * TF_UNIT) : u?.amount === 'value' ? valueUnit().raw(amount()) : amount();
    return {
      op: op(),
      sclass: s.cls,
      sid: s.id,
      dclass: d.cls,
      did: d.id,
      level: u?.level ? levelSpan().raw(level()) : 0,
      amount: u?.amount ? raw : 0,
    };
  };

  // The box drops a transform with a 0 it can't use, with no error, so it is refused here.
  const apply = () =>
    cmd.run(async () => {
      const t = build();
      if (use()?.level && t.level === 0) throw new Error('The level must be more or less than 0.');
      if (use()?.amount && t.amount === 0) throw new Error(`${amountField().label.replace(/ \(.*/, '')} must be more or less than 0.`);
      await dash.link()!.setTransform(t);
    });
  const remove = (t: Transform) => cmd.run(() => dash.link()!.removeTransform(t));
  const clearAll = () => cmd.run(() => dash.link()!.clearTransforms());

  const active = createMemo(() => table()?.entries ?? []);
  const full = createMemo(() => table()?.tableFull ?? false);
  const replacing = () => ops().length > 0 && active().some((t) => sameTransform(t, build()));

  return (
    <Show when={dash.status() === 'connected'}>
      <Panels>
        <Panel id="transform" title="Transform">
          <Show when={ops().length > 0} fallback={<p class="mut">{total() ? 'This device has one control, so nothing to give it to.' : 'Nothing cloned to transform.'}</p>}>
            <div class="labelled">
              <span class="field-l">Operation</span>
              <Segmented name="transform-op" label="Operation" value={String(op())} onChange={setOp} options={ops()} />
            </div>

            <UsagePicker
              classes={sourceClasses()}
              name="transform-source"
              value={source()}
              onChange={setPickedSource}
              classLabel="From"
              usageLabel={swapping() ? 'Control' : 'Source'}
            />
            <UsagePicker
              classes={destClasses()}
              name="transform-dest"
              value={dest()}
              onChange={setDest}
              classLabel="To"
              usageLabel={swapping() ? 'With control' : 'Target'}
            />
            <Show when={use()?.level || use()?.amount}>
              <div class="fields">
                <Show when={use()?.level}>
                  <div class="fw-s">
                    <NumberInput
                      name="transform-level"
                      label={use()?.level === 'counts' ? 'Counts a press' : unitLabel('Level', levelSpan())}
                      value={level()}
                      min={levelSpan().min < 0 ? -levelSpan().typed : 1}
                      max={levelSpan().typed}
                      precision={spanDigits(levelSpan())}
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
                      step={amountField().digits === 4 ? 0.1 : 1}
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
            <div class="pr">
              <span class="caps">
                {active().length}/{TRANSFORM_MAX_ENTRIES}
              </span>
              <Button variant="subtle" disabled={cmd.busy() || active().length === 0} onClick={clearAll}>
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
