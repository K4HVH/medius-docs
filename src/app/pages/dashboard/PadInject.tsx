// The Injection tab's controller and keyboard light panels. A drag starts from the current value, so a press sets nothing.

import { For, Index, Show, createSignal } from 'solid-js';
import { Button } from '../../../components/inputs/Button';
import { Checkbox } from '../../../components/inputs/Checkbox';
import { NumberInput } from '../../../components/inputs/NumberInput';
import {
  KEY_LIGHT,
  type OutputValue,
  PAD_AXIS,
  PAD_FULL,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  PadAxis,
  PadKind,
  PadOut,
  isPadMotor,
  isPadStick,
  isPadTrigger,
  outputKind,
} from '../../../dashboard/protocol';
import { Panel } from '../../shell/Panel';
import { Segmented } from '../../shell/Segmented';
import { Dpad } from './Dpad';
import { EffectFields, OutputField } from './OutputField';
import { firstEffect } from './outputs';
import { type PadValues, fingerAt } from './padValues';
import { type Pad, type ValueSpan, percentOf, spanText, stickName, touchName, valueSpan } from './pads';
import { createDrag, whilePressed } from './press';
import type { createRefused } from './refused';

type RefusedIn = ReturnType<typeof createRefused>['Refused'];
interface PadPanel {
  pad: Pad;
  values: PadValues;
  Refused: RefusedIn;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const onPad = (v: number) => clamp(Math.round(v), 0, PAD_FULL);

// Px of drag from a stick's centre to its edge.
const STICK_TRAVEL = 80;

// Whether a panel's values outlast the press that set them.
function createKeep(letGo: () => void) {
  const [keep, setKeep] = createSignal(false);
  return {
    keep,
    choose: (on: boolean) => {
      setKeep(on);
      if (!on) letGo();
    },
  };
}

function KeepHeld(props: { keep: ReturnType<typeof createKeep>; held: boolean; letGo: () => void }) {
  return (
    <div class="acts mid">
      <Checkbox label="Keep held" checked={props.keep.keep()} onChange={props.keep.choose} />
      <Button variant="subtle" disabled={!props.held} onClick={props.letGo}>
        Release
      </Button>
    </div>
  );
}

function PadStick(props: { name: string; x: number; axes: number[]; push: number; values: PadValues; onRelease: () => void }) {
  const span = valueSpan(PAD_AXIS, PadAxis.LeftX);
  const at = (id: number) => span.read(props.values.value(PAD_AXIS, id));
  const x = () => at(props.x);
  const y = () => at(props.x + 1);
  const held = () => x() !== 0 || y() !== 0;
  const lacks = () => (!props.axes.includes(props.x) ? 'x' : !props.axes.includes(props.x + 1) ? 'y' : undefined);
  const push = (px: number, py: number) =>
    props.values.put(props.axes.map((id) => ({ cls: PAD_AXIS, id, value: span.raw(id === props.x ? px : py) })));
  let from = { x: 0, y: 0 };
  const travel = (start: number, moved: number) => clamp(start + (moved / STICK_TRAVEL) * 100, -100, 100);
  const drag = createDrag({
    begin: () => (from = { x: x(), y: y() }),
    move: (dx, dy) => push(travel(from.x, dx), travel(from.y, dy)),
    end: () => props.onRelease(),
  });
  return (
    <div class="stick">
      <span class="field-l">{props.name}</span>
      <div
        class="drag-pad"
        classList={{ on: drag.dragging() }}
        {...drag.handlers}
        role="application"
        aria-label={`${props.name} drag pad. The buttons below push it by a fixed amount.`}
      >
        <Show when={held() || drag.dragging()} fallback={<span class="caps">Drag to push</span>}>
          <i class="drag-at" style={{ '--x': `${(x() / 100) * STICK_TRAVEL}px`, '--y': `${(y() / 100) * STICK_TRAVEL}px` }} />
        </Show>
      </div>
      <Dpad
        verb={`Push ${props.name.toLowerCase()}`}
        lacks={lacks()}
        on={(dx, dy) => whilePressed(() => push(dx * props.push, dy * props.push), props.onRelease)}
      >
        <Show when={lacks() !== 'x'}>
          <span>X {x()}%</span>
        </Show>
        <Show when={lacks() !== 'y'}>
          <span>Y {y()}%</span>
        </Show>
      </Dpad>
    </div>
  );
}

export function PadSticks(props: PadPanel) {
  const [push, setPush] = createSignal(100);
  const letGo = () => props.values.letGo(isPadStick);
  const keep = createKeep(letGo);
  const sticks = () => [PadAxis.LeftX, PadAxis.RightX].filter((x) => props.pad.stick(x).length > 0);
  const release = (x: number) => {
    if (!keep.keep()) props.values.letGo((cls, id) => isPadStick(cls, id) && id >> 1 === x >> 1);
  };
  return (
    <Panel id="pad-sticks" title="Sticks" transient>
      <div class="sticks">
        <For each={sticks()}>
          {(x) => (
            <PadStick name={stickName(x)} x={x} axes={props.pad.stick(x)} push={push()} values={props.values} onRelease={() => release(x)} />
          )}
        </For>
      </div>
      <div class="fields">
        <div class="fw-s">
          <NumberInput label="Push (%)" value={push()} min={1} max={100} precision={0} onChange={(v) => setPush(v ?? 1)} />
        </div>
        <KeepHeld keep={keep} held={props.values.any(isPadStick)} letGo={letGo} />
      </div>
      <props.Refused panel="pad-sticks" />
    </Panel>
  );
}

// An arrow key has no pointerup to release its value, so losing the focus does.
function ValueBar(props: { name: string; span: ValueSpan; value: number; onSet: (v: number) => void; onRelease: () => void }) {
  let track!: HTMLDivElement;
  let from = 0;
  const range = () => props.span.max - props.span.min;
  const fit = (v: number) => clamp(Number((Math.round(v / props.span.step) * props.span.step).toFixed(2)), props.span.min, props.span.max);
  const drag = createDrag({
    begin: () => (from = props.value),
    move: (dx) => props.onSet(fit(from + (dx / track.clientWidth) * range())),
    end: () => props.onRelease(),
  });
  const onKey = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    props.onSet(fit(props.value + by * props.span.step));
  };
  const at = (v: number) => (v - props.span.min) / range();
  return (
    <div class="labelled">
      <span class="field-l">{props.name}</span>
      <div class="sl">
        <div
          ref={track}
          class="sl-t sl-drag"
          style={{ '--p': at(props.value) }}
          {...drag.handlers}
          onKeyDown={onKey}
          onBlur={() => props.onRelease()}
          tabIndex={0}
          role="slider"
          aria-label={props.name}
          aria-valuemin={props.span.min}
          aria-valuemax={props.span.max}
          aria-valuenow={props.value}
          aria-valuetext={spanText(props.span, props.value)}
        >
          <Show when={props.span.min < 0}>
            <i class="sl-z" style={{ '--z': at(0) }} />
          </Show>
          <i class="sl-fill" style={{ '--a': Math.min(at(props.value), at(0)), '--w': Math.abs(at(props.value) - at(0)) }} />
          <b class="sl-h" />
        </div>
        <output>{spanText(props.span, props.value)}</output>
      </div>
    </div>
  );
}

type Takes = (cls: number, id: number) => boolean;

function PadBars(props: PadPanel & { id: string; title: string; cls: number; takes: Takes }) {
  const letGo = () => props.values.letGo(props.takes);
  const keep = createKeep(letGo);
  const ids = () => props.pad.ids(props.cls).filter((id) => props.takes(props.cls, id));
  return (
    <Panel id={props.id} title={props.title} transient>
      <Index each={ids()}>
        {(id) => {
          const span = () => valueSpan(props.cls, id());
          return (
            <ValueBar
              name={props.pad.name(props.cls, id())}
              span={span()}
              value={span().read(props.values.value(props.cls, id()))}
              onSet={(v) => props.values.put([{ cls: props.cls, id: id(), value: span().raw(v) }])}
              onRelease={() => {
                if (!keep.keep()) props.values.release(props.cls, id());
              }}
            />
          );
        }}
      </Index>
      <KeepHeld keep={keep} held={props.values.any(props.takes)} letGo={letGo} />
      <props.Refused panel={props.id} />
    </Panel>
  );
}

export const PadTriggers = (props: PadPanel) => (
  <PadBars {...props} id="pad-triggers" title="Triggers" cls={PAD_AXIS} takes={isPadTrigger} />
);
export const PadMotors = (props: PadPanel) => <PadBars {...props} id="pad-motors" title="Motors" cls={PAD_OUT} takes={isPadMotor} />;
export const PadMotionBars = (props: PadPanel) => (
  <PadBars {...props} id="pad-motion" title="Motion sensors" cls={PAD_MOTION} takes={(cls) => cls === PAD_MOTION} />
);

const isEffect: Takes = (cls, id) => outputKind(cls, id) === 'effect';
const isLight: Takes = (cls, id) => cls === PAD_OUT && id >= PadOut.LightColour;

export function PadEffects(props: PadPanel) {
  const ids = () => props.pad.ids(PAD_OUT).filter((id) => isEffect(PAD_OUT, id));
  const [picked, setPicked] = createSignal<number>(PadOut.EffectRight);
  const id = () => (ids().includes(picked()) ? picked() : ids()[0]);
  const [draft, setDraft] = createSignal(firstEffect());
  return (
    <Panel id="pad-effects" title="Trigger effects" transient>
      <Show when={ids().length > 1}>
        <div class="labelled">
          <span class="field-l">Trigger</span>
          <Segmented
            name="effect-trigger"
            label="Trigger"
            value={String(id())}
            onChange={(v) => setPicked(Number(v))}
            options={ids().map((i) => ({ value: String(i), label: i === PadOut.EffectLeft ? 'Left' : 'Right' }))}
          />
        </div>
      </Show>
      <EffectFields name="effect" value={draft()} onChange={setDraft} />
      <div class="acts">
        <Button variant="secondary" onClick={() => props.values.set({ cls: PAD_OUT, id: id(), value: draft() })}>
          Set
        </Button>
        <Button variant="subtle" disabled={!props.values.output(PAD_OUT, id())} onClick={() => props.values.release(PAD_OUT, id())}>
          Release
        </Button>
      </div>
      <props.Refused panel="pad-effects" />
    </Panel>
  );
}

// The panel's title says light: "Light colour" reads Colour, "Player lights" Player.
const lightLabel = (name: string) => {
  const short = name.replace(/^Light /, '').replace(/ lights?$/, '');
  return short[0].toUpperCase() + short.slice(1);
};

// A light has no Keep held: it stays set until released.
function Lights(props: PadPanel & { id: string; title: string; cls: number; takes: Takes }) {
  const ids = () => props.pad.ids(props.cls).filter((id) => props.takes(props.cls, id));
  return (
    <Panel id={props.id} title={props.title} transient>
      <Index each={ids()}>
        {(id) => (
          <OutputField
            pad={props.pad}
            cls={props.cls}
            id={id()}
            label={lightLabel(props.pad.name(props.cls, id()))}
            value={props.values.output(props.cls, id())}
            onChange={(value: OutputValue) => props.values.set({ cls: props.cls, id: id(), value })}
          />
        )}
      </Index>
      <div class="acts">
        <Button variant="secondary" disabled={!props.values.any(props.takes)} onClick={() => props.values.letGo(props.takes)}>
          Release
        </Button>
      </div>
      <props.Refused panel={props.id} />
    </Panel>
  );
}
export const PadLights = (props: PadPanel) => <Lights {...props} id="pad-lights" title="Lights" cls={PAD_OUT} takes={isLight} />;
export const KeyLights = (props: PadPanel) => (
  <Lights {...props} id="key-lights" title="Keyboard lights" cls={KEY_LIGHT} takes={(cls) => cls === KEY_LIGHT} />
);

export function PadTouchpad(props: PadPanel & { down: (id: number) => boolean; press: (id: number) => void; lift: (id: number) => void }) {
  const [finger, setFinger] = createSignal(0);
  const ids = () => props.pad.ids(PAD_TOUCH);
  const keep = createKeep(() => ids().filter(props.down).forEach(props.lift));
  const spot = (id: number) => props.values.finger(id);
  const place = (id: number, x: number, y: number) => fingerAt(id, { x: onPad(x), y: onPad(y) });
  // The position goes first: a finger goes down where MOVE last put it.
  const putDown = (id: number, x: number, y: number) => {
    props.values.setNow(place(id, x, y));
    if (!props.down(id)) props.press(id);
  };
  const move = (id: number, x: number, y: number) => props.values.set(place(id, x, y));

  let area!: HTMLDivElement;
  let dragged = 0;
  const under = (e: PointerEvent): [number, number] => {
    const r = area.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * PAD_FULL, ((e.clientY - r.top) / r.height) * PAD_FULL];
  };
  const drag = createDrag({
    begin: (e) => {
      dragged = finger();
      putDown(dragged, ...under(e));
    },
    move: (_dx, _dy, e) => move(dragged, ...under(e)),
    end: () => {
      if (!keep.keep()) props.lift(dragged);
    },
  });
  const Place = (p: { label: string; at: number; put: (v: number) => void }) => (
    <div class="fw-s">
      <NumberInput
        label={p.label}
        value={percentOf(p.at)}
        min={0}
        max={100}
        precision={0}
        // The field rounds, so an unchanged one would still move the finger.
        onChange={(v) => (v ?? 0) !== percentOf(p.at) && p.put(((v ?? 0) / 100) * PAD_FULL)}
      />
    </div>
  );
  const which = () => (props.pad.kind() === PadKind.Steam ? 'Trackpad' : 'Finger');
  return (
    <Panel id="pad-touch" title={touchName(props.pad.kind())} transient>
      <Show when={ids().length > 1}>
        <div class="labelled">
          <span class="field-l">{which()}</span>
          <Segmented
            name="pad-finger"
            label={which()}
            value={String(finger())}
            onChange={(v) => setFinger(Number(v))}
            options={ids().map((id) => ({ value: String(id), label: props.pad.name(PAD_TOUCH, id) }))}
          />
        </div>
      </Show>
      <div
        ref={area}
        class="drag-pad drag-pad--touch"
        classList={{ on: drag.dragging() }}
        {...drag.handlers}
        role="application"
        aria-label={`${touchName(props.pad.kind())}. The fields and buttons below place the finger.`}
      >
        <Show when={ids().some(props.down)} fallback={<span class="caps">Drag to move the finger</span>}>
          <For each={ids().filter(props.down)}>
            {(id) => (
              <i
                class="drag-at"
                classList={{ dim: id !== finger() }}
                style={{ '--x': `${(spot(id).x / PAD_FULL - 0.5) * 100}cqw`, '--y': `${(spot(id).y / PAD_FULL - 0.5) * 100}cqh` }}
              />
            )}
          </For>
        </Show>
      </div>
      <div class="fields">
        <Place label="X (%)" at={spot(finger()).x} put={(x) => move(finger(), x, spot(finger()).y)} />
        <Place label="Y (%)" at={spot(finger()).y} put={(y) => move(finger(), spot(finger()).x, y)} />
      </div>
      <div class="acts mid">
        <Button variant="secondary" disabled={props.down(finger())} onClick={() => putDown(finger(), spot(finger()).x, spot(finger()).y)}>
          Press
        </Button>
        <Button variant="secondary" disabled={!props.down(finger())} onClick={() => props.lift(finger())}>
          Release
        </Button>
        <Checkbox label="Keep held" checked={keep.keep()} onChange={keep.choose} />
      </div>
      <props.Refused panel="pad-touch" />
    </Panel>
  );
}
