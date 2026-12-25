// One control's value for a clip's tick: a pad's stick, trigger, sensor or finger, or an output.

import { type Accessor, Index, Show, createSignal } from 'solid-js';
import { NumberInput } from '../../../components/inputs/NumberInput';
import {
  KEY_LIGHT,
  type OutputValue,
  PAD_AXIS,
  PAD_FULL,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  PadMotion,
  isPadStick,
  outputKind,
  padMotionOf,
} from '../../../dashboard/protocol';
import { Segmented } from '../../shell/Segmented';
import { Select } from '../../shell/Select';
import { OutputField } from './OutputField';
import { firstOutput } from './outputs';
import { type Setting, settingKey } from './padValues';
import { type Pad, spanDigits, stickLabel, valueSpan } from './pads';

interface Control {
  key: string;
  name: string;
  cls: number;
  id: number;
  // The controls one move sets: a stick's X and Y, a sensor's three axes. Empty for an output.
  parts: { id: number; field: number; name: string }[];
}

export interface ClipValueDraft {
  pad: Pad;
  controls: Accessor<Control[]>;
  control: Accessor<Control>;
  choose: (key: string) => void;
  numbers: Accessor<number[]>;
  setNumber: (field: number, v: number) => void;
  output: Accessor<OutputValue>;
  setOutput: (v: OutputValue) => void;
  releases: Accessor<boolean>;
  setReleases: (on: boolean) => void;
  setting: Accessor<Setting>;
}

const AXES = ['X', 'Y', 'Z'];

export function createClipValueDraft(pad: Pad): ClipValueDraft {
  const [picked, setPicked] = createSignal('');
  // Typed values by control; an untouched control keeps its starting values.
  const [typed, setTyped] = createSignal<Record<string, number[]>>({});
  const [set, setSet] = createSignal<Record<string, OutputValue>>({});
  const [releases, setReleases] = createSignal(false);

  const move = (cls: number, ids: number[], name: string): Control[] => {
    const parts = ids.map((id) => ({ id, field: padMotionOf(cls, id)!.field }));
    const at = parts.map((p) => ({ ...p, name: ids.length > 1 ? AXES[p.field] : 'Value' }));
    return ids.length ? [{ key: `${cls}:${ids[0]}`, name, cls, id: ids[0], parts: at }] : [];
  };
  const controls = (): Control[] => {
    const motion = (from: number, name: string) => move(PAD_MOTION, pad.ids(PAD_MOTION).filter((id) => id >= from && id < from + 3), name);
    const outputs = [PAD_OUT, KEY_LIGHT].flatMap((cls) => pad.ids(cls).filter((id) => outputKind(cls, id)).map((id) => ({ cls, id })));
    return [
      ...pad.ids(PAD_AXIS).flatMap((id) => {
        if (!isPadStick(PAD_AXIS, id)) return move(PAD_AXIS, [id], pad.name(PAD_AXIS, id));
        const stick = pad.stick(id);
        return stick[0] === id ? move(PAD_AXIS, stick, stickLabel(stick)) : [];
      }),
      ...motion(PadMotion.GyroX, 'Gyro'),
      ...motion(PadMotion.AccelX, 'Accelerometer'),
      ...pad.ids(PAD_TOUCH).map((id) => ({
        key: `${PAD_TOUCH}:${id}`,
        name: pad.name(PAD_TOUCH, id),
        cls: PAD_TOUCH,
        id,
        parts: [0, 1].map((field) => ({ id, field, name: AXES[field] })),
      })),
      ...outputs.map(({ cls, id }) => ({ key: settingKey({ cls, id, value: null }), name: pad.name(cls, id), cls, id, parts: [] })),
    ];
  };
  const control = () => controls().find((c) => c.key === picked()) ?? controls()[0];
  const numbers = () => {
    const { key, cls } = control();
    return typed()[key] ?? (cls === PAD_TOUCH ? [50, 50] : cls === PAD_MOTION ? [0, 0, 0] : [50, 0]);
  };
  const output = () => set()[control().key] ?? firstOutput(control().cls, control().id);

  const setting = (): Setting => {
    const { cls, id, parts } = control();
    if (!parts.length) return { cls, id, value: releases() ? null : output() };
    const { motion } = padMotionOf(cls, id)!;
    const raw = (v: number) => (cls === PAD_TOUCH ? Math.round((v / 100) * PAD_FULL) : valueSpan(cls, id).raw(v));
    const values = Array.from({ length: cls === PAD_MOTION ? 3 : cls === PAD_TOUCH || isPadStick(cls, id) ? 2 : 1 }, () => 0);
    for (const p of parts) values[p.field] = raw(numbers()[p.field]);
    return { motion, values };
  };

  return {
    pad,
    controls,
    control,
    choose: setPicked,
    numbers,
    setNumber: (field, v) => setTyped((was) => ({ ...was, [control().key]: numbers().map((n, i) => (i === field ? v : n)) })),
    output,
    setOutput: (v) => setSet((was) => ({ ...was, [control().key]: v })),
    releases,
    setReleases,
    setting,
  };
}

export function ClipValueFields(props: { draft: ClipValueDraft }) {
  const d = () => props.draft;
  const touch = () => d().control().cls === PAD_TOUCH;
  const span = () => valueSpan(d().control().cls, d().control().id);
  return (
    <>
      <div class="labelled">
        <span class="field-l">Control</span>
        <Select
          label="Control"
          value={d().control().key}
          onChange={d().choose}
          options={d().controls().map((c) => ({ value: c.key, label: c.name }))}
        />
      </div>
      <Show
        when={d().control().parts.length > 0}
        fallback={
          <>
            <div class="labelled">
              <span class="field-l">Action</span>
              <Segmented
                name="clip-value-action"
                label="Action"
                value={d().releases() ? 'release' : 'set'}
                onChange={(v) => d().setReleases(v === 'release')}
                options={[
                  { value: 'set', label: 'Set' },
                  { value: 'release', label: 'Release' },
                ]}
              />
            </div>
            <Show when={!d().releases()}>
              <OutputField
                pad={d().pad}
                cls={d().control().cls}
                id={d().control().id}
                value={d().output()}
                onChange={d().setOutput}
              />
            </Show>
          </>
        }
      >
        <div class="fields">
          <Index each={d().control().parts}>
            {(p) => (
              <div class="fw-s">
                <NumberInput
                  name={`clip-value-${p().field}`}
                  label={`${p().name} (${touch() ? '%' : span().unit.trim()})`}
                  value={d().numbers()[p().field]}
                  min={touch() || span().min === 0 ? 0 : -span().typed}
                  max={touch() ? 100 : span().typed}
                  precision={spanDigits(span())}
                  onChange={(v) => d().setNumber(p().field, v ?? 0)}
                />
              </div>
            )}
          </Index>
        </div>
      </Show>
    </>
  );
}
