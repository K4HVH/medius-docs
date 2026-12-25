// The latest value of each controller input and output the box streams, and what is held in each class.

import { type Accessor, Index, Show, createEffect, createSignal, on, onCleanup } from 'solid-js';
import {
  Direction,
  KEY_LIGHT,
  PAD_AXIS,
  PAD_FULL,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  PAD_UNTIL_CHANGED,
  PadAxis,
  PadEffect,
  PadMotion,
  type PadValue,
  isPadClass,
} from '../../../dashboard/protocol';
import { Panel } from '../../shell/Panel';
import type { InputEventEntry } from './context';
import { toHex } from './hex';
import { EFFECT_NAMES, colourText, effectText, lightText } from './outputs';
import { type Pad, stickLabel, valueSpan, valueText } from './pads';

const at = (cls: number, id: number) => `${cls}:${id}`;

const heldAt = (cls: number) => `${cls}:held`;

// A controller's value, or what is held in one class: for the keyboard lights, those that are on.
type LiveValue = PadValue | { kind: 'held'; ids: number[] };
type LiveValues = ReadonlyMap<string, LiveValue>;

export function createPadLive(events: Accessor<InputEventEntry[]>, added: Accessor<number>) {
  const [values, setValues] = createSignal<LiveValues>(new Map());
  const put = (key: string, v: LiveValue) => setValues((m) => new Map(m).set(key, v));

  // A motor stops by itself when its time is up, with no event.
  const stops = new Map<string, ReturnType<typeof setTimeout>>();
  const clearStops = () => {
    stops.forEach(clearTimeout);
    stops.clear();
  };
  onCleanup(clearStops);

  createEffect(
    on(added, (n, seen) => {
      const list = events();
      const fresh = Math.min(n - (seen ?? n), list.length);
      for (const { ev } of list.slice(list.length - fresh)) {
        if (ev.kind === 'usages') put(heldAt(ev.snapshot.cls), { kind: 'held', ids: ev.snapshot.usages.map((u) => u.id) });
        if (ev.kind !== 'pad') continue;
        const key = at(ev.pad.cls, ev.pad.id);
        const v = ev.pad.value;
        put(key, v);
        if (v.kind !== 'motor') continue;
        clearTimeout(stops.get(key));
        if (v.level > 0 && v.ms < PAD_UNTIL_CHANGED) {
          stops.set(key, setTimeout(() => put(key, { kind: 'motor', level: 0, ms: 0 }), v.ms));
        }
      }
    }),
  );

  return {
    values,
    // What is held in a class, null until its first snapshot.
    held: (cls: number): number[] | null => {
      const v = values().get(heldAt(cls));
      return v?.kind === 'held' ? v.ids : null;
    },
    reset: () => {
      clearStops();
      setValues(new Map());
    },
    // A controller that leaves its dongle has no values.
    padGone: () => {
      clearStops();
      setValues((m) => new Map([...m].filter(([key]) => !isPadClass(parseInt(key, 10)))));
    },
  };
}

const level = (v: number, full: number) => `${Math.round((v / full) * 100)}%`;
const triple = (v: readonly number[], one: number, digits: number, unit: string) =>
  `${v.map((n) => (n / one).toFixed(digits)).join(', ')} ${unit}`;

interface Row {
  name: string;
  key: string;
  text: (v: LiveValue) => string;
}

function Values(props: { rows: Row[]; values: LiveValues; none: string }) {
  return (
    <table class="vals" data-search-skip>
      <tbody>
        <Index each={props.rows}>
          {(row) => {
            const v = () => props.values.get(row().key);
            return (
              <tr>
                <td>{row().name}</td>
                <td>
                  <Show when={v()} fallback={<span class="mut">{props.none}</span>}>
                    {(value) => (
                      <>
                        <Show when={value().kind === 'colour'}>
                          <i class="swatch" style={{ '--c': row().text(value()) }} />
                        </Show>
                        {row().text(value())}
                      </>
                    )}
                  </Show>
                </td>
              </tr>
            );
          }}
        </Index>
      </tbody>
    </table>
  );
}

interface LiveProps {
  pad: Pad;
  values: LiveValues;
  watches: (cls: number, id: number, dir?: Direction) => boolean;
}

const both = (props: LiveProps, cls: number, id: number) =>
  props.watches(cls, id, Direction.Positive) && props.watches(cls, id, Direction.Negative);
// Whether every change of a value sends an event, so that its row is never out of date.
const followed = (props: LiveProps, cls: number, id: number) =>
  valueSpan(cls, id).min < 0 ? both(props, cls, id) : props.watches(cls, id, Direction.Positive);

export function PadValues(props: LiveProps) {
  const stick = (x: number) => props.pad.stick(x).filter((id) => followed(props, PAD_AXIS, id));
  // Every native report sends a watched motion axis, and the event carries all six.
  const motion = (first: number) => props.pad.ids(PAD_MOTION).includes(first) && props.pad.ids(PAD_MOTION).some((id) => followed(props, PAD_MOTION, id));
  const axis = (ids: number[], name: (ids: number[]) => string): Row[] => {
    if (!ids.length) return [];
    const read = (v: LiveValue): string => {
      if (v.kind !== 'axes') return '';
      const all = [v.lx, v.ly, v.rx, v.ry, v.lt, v.rt];
      return ids.map((id) => valueText(PAD_AXIS, id, all[id])).join(', ');
    };
    return [{ name: name(ids), key: at(PAD_AXIS, 0), text: read }];
  };
  const trigger = (id: number) =>
    axis(props.pad.ids(PAD_AXIS).filter((i) => i === id && followed(props, PAD_AXIS, i)), () => props.pad.name(PAD_AXIS, id));
  const rows = (): Row[] => [
    ...axis(stick(PadAxis.LeftX), stickLabel),
    ...axis(stick(PadAxis.RightX), stickLabel),
    ...trigger(PadAxis.LeftTrigger),
    ...trigger(PadAxis.RightTrigger),
    ...(motion(PadMotion.GyroX)
      ? [{ name: 'Gyro', key: at(PAD_MOTION, 0), text: (v: LiveValue) => (v.kind === 'motion' ? triple(v.gyro, 1000, 1, '°/s') : '') }]
      : []),
    ...(motion(PadMotion.AccelX)
      ? [{ name: 'Accelerometer', key: at(PAD_MOTION, 0), text: (v: LiveValue) => (v.kind === 'motion' ? triple(v.accel, 1_000_000, 2, 'g') : '') }]
      : []),
    ...props.pad
      .ids(PAD_TOUCH)
      .filter((id) => both(props, PAD_TOUCH, id))
      .map((id) => ({
        name: props.pad.name(PAD_TOUCH, id),
        key: at(PAD_TOUCH, id),
        text: (v: LiveValue) =>
          v.kind === 'finger' ? `${v.down ? 'Down at' : 'Lifted at'} ${level(v.x, PAD_FULL)}, ${level(v.y, PAD_FULL)}` : '',
      })),
  ];
  return (
    <Show when={rows().length > 0}>
      <Panel id="catch-pad" title="Controller values" transient>
        <Values rows={rows()} values={props.values} none="No report yet" />
      </Panel>
    </Show>
  );
}

const outputText = (id: number) => (v: LiveValue): string => {
  if (v.kind === 'motor') {
    const text = level(v.level, PAD_FULL);
    if (!v.level) return text;
    return v.ms === PAD_UNTIL_CHANGED ? `${text} until changed` : `${text} for ${v.ms} ms`;
  }
  if (v.kind === 'haptic') return level(v.peak, 32768);
  if (v.kind === 'effect') return v.type === PadEffect.Other ? `${EFFECT_NAMES[v.type]} [${toHex(v.effect)}]` : effectText(v);
  if (v.kind === 'colour') return colourText(v);
  return v.kind === 'light' ? lightText(id, v.level) : '';
};

export function PadOutput(props: LiveProps) {
  const rows = (): Row[] =>
    props.pad
      .ids(PAD_OUT)
      .filter((id) => followed(props, PAD_OUT, id))
      .map((id) => ({ name: props.pad.name(PAD_OUT, id), key: at(PAD_OUT, id), text: outputText(id) }));
  return (
    <Show when={rows().length > 0}>
      <Panel id="catch-output" title="Controller output" transient>
        <Values rows={rows()} values={props.values} none="Not set yet" />
      </Panel>
    </Show>
  );
}

export function LitLights(props: LiveProps) {
  const rows = (): Row[] =>
    props.pad
      .ids(KEY_LIGHT)
      .filter((id) => both(props, KEY_LIGHT, id))
      .map((id) => ({
        name: props.pad.name(KEY_LIGHT, id),
        key: heldAt(KEY_LIGHT),
        text: (v) => (v.kind === 'held' && v.ids.includes(id) ? 'On' : 'Off'),
      }));
  return (
    <Show when={rows().length > 0}>
      <Panel id="catch-lights" title="Keyboard lights" transient>
        <Values rows={rows()} values={props.values} none="Not set yet" />
      </Panel>
    </Show>
  );
}
