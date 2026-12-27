// What this page has set that stays until it's changed: a controller's values and outputs, and a keyboard's lights.

import { type Accessor, createSignal } from 'solid-js';
import {
  MOTION_ACCEL,
  MOTION_GYRO,
  type Output,
  type OutputValue,
  PAD_AXIS,
  PAD_MOTION,
  PAD_TOUCH,
  PAD_FULL,
  type PadMove,
  PadMotion,
  type Usage,
  isFingerMotion,
  isPadStick,
  padMotionOf,
  padMoveFields,
} from '../../../dashboard/protocol';
import { outputText } from './outputs';
import { type Pad, percentOf, spanText, stickLabel, valueSpan, valueText } from './pads';

export type Setting = PadMove | Output;
type Takes = (cls: number, id: number) => boolean;

export const isMove = (s: Setting): s is PadMove => 'motion' in s;
export const settingKey = (s: Setting): string => (isMove(s) ? `move:${s.motion}` : `out:${s.cls}:${s.id}`);

const MOVED = [PAD_AXIS, PAD_MOTION, PAD_TOUCH].flatMap((cls) =>
  [0, 1, 2, 3, 4, 5].map((id) => ({ cls, id, motion: padMotionOf(cls, id)?.motion })),
);
const controlsOf = (s: Setting): Usage[] => (isMove(s) ? MOVED.filter((c) => c.motion === s.motion) : [s]);

export const fingerAt = (id: number, { x, y }: { x: number; y: number }): PadMove => ({
  motion: padMotionOf(PAD_TOUCH, id)!.motion,
  values: [x, y],
});

// The setting that hands the control back: 0 for a move, a release for an output.
const cleared = (s: Setting): Setting => (isMove(s) ? { ...s, values: s.values.map(() => 0) } : { ...s, value: null });
const isCleared = (s: Setting): boolean =>
  isMove(s) ? !isFingerMotion(s.motion) && s.values.every((v) => v === 0) : s.value === null;

export interface PadValues {
  // Everything set except finger positions, which reach the PC only while a finger is down.
  list: Accessor<Setting[]>;
  any: (which: Takes) => boolean;
  // A move's number or a motor's level, 0 when not set.
  value: (cls: number, id: number) => number;
  finger: (id: number) => { x: number; y: number };
  output: (cls: number, id: number) => OutputValue | null;
  // Sets numbers by control; a stick's X and Y in one call reach the PC in one report.
  put: (items: { cls: number; id: number; value: number }[]) => void;
  set: (s: Setting) => void;
  // Sets one ahead of any that wait, so a command sent after it finds it in place.
  setNow: (s: Setting) => void;
  // Hands one control back.
  release: (cls: number, id: number) => void;
  letGo: (which: Takes) => void;
  letGoOf: (key: string) => void;
  // For values the box has already released.
  forget: (which: Takes) => void;
}

export function createPadValues(send: (s: Setting) => Promise<boolean>): PadValues {
  const [kept, setKept] = createSignal<Setting[]>([]);
  const list = () => kept().filter((s) => !isMove(s) || !isFingerMotion(s.motion));
  // The newest setting of each control while a frame is on its way, so a drag never queues up.
  const waiting = new Map<string, Setting>();
  let sending = false;

  const covers = (which: Takes) => (s: Setting) => controlsOf(s).some((c) => which(c.cls, c.id));
  const record = (s: Setting) =>
    setKept((prev) => {
      const next = new Map(prev.map((x) => [settingKey(x), x]));
      if (isCleared(s)) next.delete(settingKey(s));
      else next.set(settingKey(s), s);
      return [...next.values()];
    });
  const deliver = async (s: Setting) => {
    if (await send(s)) return;
    // A newer one that still waits stays listed, or letting go would miss it.
    if (!waiting.has(settingKey(s))) setKept((prev) => prev.filter((x) => settingKey(x) !== settingKey(s)));
  };
  const pump = async () => {
    if (sending) return;
    sending = true;
    for (let next = waiting.values().next(); !next.done; next = waiting.values().next()) {
      waiting.delete(settingKey(next.value));
      await deliver(next.value);
    }
    sending = false;
  };
  const set = (s: Setting) => {
    record(s);
    waiting.set(settingKey(s), s);
    void pump();
  };

  const fields = (motion: number): number[] => {
    const at = kept().find((s) => isMove(s) && s.motion === motion) as PadMove | undefined;
    // The box puts a finger no MOVE has placed at the touchpad's centre.
    return at?.values ?? Array.from({ length: padMoveFields(motion) }, () => (isFingerMotion(motion) ? Math.ceil(PAD_FULL / 2) : 0));
  };
  const output = (cls: number, id: number): OutputValue | null => {
    const at = kept().find((s) => !isMove(s) && s.cls === cls && s.id === id) as Output | undefined;
    return at?.value ?? null;
  };
  const put: PadValues['put'] = (items) => {
    const moves = new Map<number, number[]>();
    for (const { cls, id, value } of items) {
      const at = padMotionOf(cls, id);
      if (!at) {
        set({ cls, id, value: { kind: 'motor', level: value } });
        continue;
      }
      const values = moves.get(at.motion) ?? [...fields(at.motion)];
      values[at.field] = value;
      moves.set(at.motion, values);
    }
    for (const [motion, values] of moves) set({ motion, values });
  };

  return {
    list,
    any: (which) => list().some(covers(which)),
    value: (cls, id) => {
      const at = padMotionOf(cls, id);
      if (at) return fields(at.motion)[at.field];
      const v = output(cls, id);
      return v?.kind === 'motor' ? v.level : 0;
    },
    finger: (id) => {
      const [x, y] = fields(padMotionOf(PAD_TOUCH, id)!.motion);
      return { x, y };
    },
    output,
    put,
    set,
    setNow: (s) => {
      waiting.delete(settingKey(s));
      record(s);
      void deliver(s);
    },
    release: (cls, id) => {
      if (padMotionOf(cls, id)) put([{ cls, id, value: 0 }]);
      else if (output(cls, id)) set({ cls, id, value: null });
    },
    letGo: (which) => list().filter(covers(which)).map(cleared).forEach(set),
    letGoOf: (key) => list().filter((s) => settingKey(s) === key).map(cleared).forEach(set),
    forget: (which) => {
      const gone = covers(which);
      for (const [k, s] of waiting) if (gone(s)) waiting.delete(k);
      setKept((prev) => prev.filter((s) => !gone(s)));
    },
  };
}

// One setting in words; a stick names only the axes the controller has.
export function settingText(s: Setting, pad: Pad): string {
  if (!isMove(s)) return `${pad.name(s.cls, s.id)} ${s.value ? outputText(s.id, s.value) : 'released'}`;
  const [{ cls, id }] = controlsOf(s);
  if (cls === PAD_TOUCH) return `${pad.name(cls, id)} at ${s.values.map((v) => `${percentOf(v)}%`).join(', ')}`;
  if (isPadStick(cls, id)) {
    const axes = [id, id + 1].filter((axis, i) => s.values[i] !== 0 || pad.stick(id).includes(axis));
    return `${stickLabel(axes)} ${axes.map((axis) => valueText(cls, axis, s.values[axis - id])).join(', ')}`;
  }
  if (s.motion === MOTION_GYRO || s.motion === MOTION_ACCEL) {
    const span = valueSpan(PAD_MOTION, id);
    const [x, y, z] = s.values.map((v) => Number(span.read(v).toFixed(2)));
    return `${id === PadMotion.GyroX ? 'Gyro' : 'Accelerometer'} ${x}, ${y}, ${z}${span.unit}`;
  }
  return `${pad.name(cls, id)} ${spanText(valueSpan(cls, id), valueSpan(cls, id).read(s.values[0]))}`;
}
