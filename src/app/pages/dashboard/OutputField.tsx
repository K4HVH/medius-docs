// The Injection tab sends each change to an output; a clip's tick keeps it as a draft.

import { For, Show } from 'solid-js';
import { Button } from '../../../components/inputs/Button';
import { Checkbox } from '../../../components/inputs/Checkbox';
import { NumberInput } from '../../../components/inputs/NumberInput';
import {
  EFFECT_STRENGTH_MAX,
  EFFECT_ZONE_MAX,
  type OutputValue,
  PAD_OUT,
  PadEffect,
  PadOut,
  WEAPON_ZONE_MAX,
  WEAPON_ZONE_MIN,
  outputKind,
} from '../../../dashboard/protocol';
import { Range } from '../../shell/Range';
import { Segmented } from '../../shell/Segmented';
import { EFFECT_NAMES, MUTE_NAMES, colourOf, colourText, fitEffect } from './outputs';
import { type Pad, valueSpan } from './pads';

type Effect = OutputValue & { kind: 'effect' };
const EFFECTS = [PadEffect.Off, PadEffect.Feedback, PadEffect.Weapon, PadEffect.Vibration];

export function EffectFields(props: { name: string; value: Effect; onChange: (v: Effect) => void }) {
  const set = (part: Partial<Effect>) => props.onChange(fitEffect({ ...props.value, ...part }));
  const weapon = () => props.value.type === PadEffect.Weapon;
  const number = (label: string, part: 'start' | 'end' | 'strength' | 'hz', min: number, max: number) => (
    <div class="fw-s">
      <NumberInput
        name={`${props.name}-${part}`}
        label={label}
        value={props.value[part]}
        min={min}
        max={max}
        precision={0}
        onChange={(v) => set({ [part]: v ?? min })}
      />
    </div>
  );
  return (
    <>
      <div class="labelled">
        <span class="field-l">Effect</span>
        <Segmented
          name={`${props.name}-type`}
          label="Effect"
          value={String(props.value.type)}
          onChange={(v) => set({ type: Number(v) })}
          options={EFFECTS.map((e) => ({ value: String(e), label: EFFECT_NAMES[e] }))}
        />
      </div>
      <Show when={props.value.type !== PadEffect.Off}>
        <div class="fields">
          {number('First zone', 'start', weapon() ? WEAPON_ZONE_MIN : 0, weapon() ? WEAPON_ZONE_MAX - 1 : EFFECT_ZONE_MAX)}
          {number('Last zone', 'end', props.value.start + (weapon() ? 1 : 0), weapon() ? WEAPON_ZONE_MAX : EFFECT_ZONE_MAX)}
          {number('Strength', 'strength', 1, EFFECT_STRENGTH_MAX)}
          <Show when={props.value.type === PadEffect.Vibration}>{number('Frequency (Hz)', 'hz', 1, 255)}</Show>
        </div>
      </Show>
    </>
  );
}

// `value` is null while the game's value is in force, and then nothing is picked.
export function OutputField(props: {
  pad: Pad;
  cls: number;
  id: number;
  label?: string;
  value: OutputValue | null;
  onChange: (v: OutputValue) => void;
}) {
  const name = () => props.pad.name(props.cls, props.id);
  const field = () => `out-${props.cls}-${props.id}`;
  const level = () => (props.value?.kind === 'light' ? props.value.level : 0);
  const light = (n: number) => props.onChange({ kind: 'light', level: n });
  const choice = (options: string[], at: number | null, pick: (n: number) => void) => (
    <Segmented
      name={field()}
      label={name()}
      value={at === null ? undefined : String(at)}
      onChange={(v) => pick(Number(v))}
      options={options.map((label, i) => ({ value: String(i), label }))}
    />
  );
  const colour = () => (props.value?.kind === 'colour' ? props.value : null);
  // While the game's value is in force these fields already show 0, so setting 0 takes a button.
  const canDarken = () => props.cls === PAD_OUT && [PadOut.LightColour, PadOut.LightPlayer, PadOut.LightGuide].includes(props.id);
  const dark = () => (colour() ? colourText(colour()!) === '#000000' : props.value !== null && level() === 0);
  const darken = () => (props.id === PadOut.LightColour ? props.onChange({ kind: 'colour', r: 0, g: 0, b: 0 }) : light(0));
  const span = () => valueSpan(props.cls, props.id);
  const control = () => {
    switch (outputKind(props.cls, props.id)) {
      case 'motor':
        return (
          <Range
            label={name()}
            min={0}
            max={100}
            value={props.value?.kind === 'motor' ? span().read(props.value.level) : 0}
            format={(v) => `${v}%`}
            onChange={(v) => props.onChange({ kind: 'motor', level: span().raw(v) })}
          />
        );
      case 'colour':
        return (
          <label class="colour">
            <input
              type="color"
              name={field()}
              aria-label={name()}
              value={colour() ? colourText(colour()!) : '#000000'}
              onInput={(e) => props.onChange({ kind: 'colour', ...colourOf(e.currentTarget.value) })}
            />
            <span data-search-skip>{colour() ? colourText(colour()!) : 'Not set'}</span>
          </label>
        );
      case 'key':
        return choice(['Off', 'On'], props.value?.kind === 'key' ? Number(props.value.on) : null, (n) =>
          props.onChange({ kind: 'key', on: n === 1 }),
        );
      case 'light':
        if (props.id === PadOut.LightMute) return choice(MUTE_NAMES, props.value ? level() : null, light);
        if (props.id === PadOut.LightGuide) return <Range label={name()} min={0} max={255} value={level()} onChange={light} />;
        return (
          <div class="checks">
            <For each={Array.from({ length: props.pad.playerLights() }, (_, i) => i)}>
              {(i) => (
                <Checkbox
                  label={String(i + 1)}
                  checked={((level() >> i) & 1) === 1}
                  onChange={(on) => light(on ? level() | (1 << i) : level() & ~(1 << i))}
                />
              )}
            </For>
          </div>
        );
      default:
        return null;
    }
  };
  return (
    <Show
      when={outputKind(props.cls, props.id) !== 'effect'}
      fallback={<EffectFields name={field()} value={props.value as Effect} onChange={props.onChange} />}
    >
      <div class="labelled">
        <span class="field-l">{props.label ?? name()}</span>
        <Show when={canDarken()} fallback={control()}>
          <div class="acts mid">
            {control()}
            <Button variant="subtle" disabled={dark()} aria-label={`${name()} off`} onClick={darken}>
              Off
            </Button>
          </div>
        </Show>
      </div>
    </Show>
  );
}
