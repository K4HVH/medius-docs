// A patch is stored even with imperfect clones off; only Apply waits for the opt-in. The clone serves
// the set it last enumerated with; the applied and pending flags compare that set with the store.

import { A } from '@solidjs/router';
import { Index, Show, createSignal } from 'solid-js';
import { Button } from '../../../components/inputs/Button';
import { Chip } from '../../../components/display/Chip';
import { NumberInput } from '../../../components/inputs/NumberInput';
import { TextField } from '../../../components/inputs/TextField';
import { type PatchInfo, PATCH_POOL, PATCHES_MAX, PatchSection, patchSectionName } from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { createCommand } from './action';
import { Panel } from '../../shell/Panel';
import { Select } from '../../shell/Select';
import { displayName, parseHex } from './hex';

const SECTIONS = [
  PatchSection.Device,
  PatchSection.Config,
  PatchSection.Report,
  PatchSection.String,
  PatchSection.Bos,
];
const SECTION_OPTIONS = SECTIONS.map((s) => ({
  value: String(s),
  label: `${displayName(patchSectionName(s))} descriptor`,
}));

// What the offset counts from. A string patch has no offset.
const SECTION_BLURB: Record<number, string> = {
  [PatchSection.Device]: 'Offset into the 18-byte device descriptor.',
  [PatchSection.Config]: 'Offset into the whole configuration, interfaces and endpoints included.',
  [PatchSection.Report]: "Offset into that interface's report descriptor.",
  [PatchSection.String]: 'The bytes (≤126, one per character) replace the whole string. A 00 byte ends the string early.',
  [PatchSection.Bos]: 'Offset into the BOS descriptor.',
};

const usesCfg = (s: PatchSection | null) => s === PatchSection.Config || s === PatchSection.Report;
const usesIndex = (s: PatchSection | null) => s === PatchSection.Report || s === PatchSection.String;
const usesOffset = (s: PatchSection | null) => s !== PatchSection.String;

// A chip wider than its panel wraps, so a patch's chip names only what addresses the patch.
const describe = (e: PatchInfo): string => {
  const narrow: string[] = [];
  if (e.section === PatchSection.Report) narrow.push(`cfg ${e.cfg}`, `interface ${e.index}`);
  else if (e.section === PatchSection.Config) narrow.push(String(e.cfg));
  else if (e.section === PatchSection.String) narrow.push(String(e.index));
  const head = [displayName(patchSectionName(e.section)), ...narrow].join(' ');
  return usesOffset(e.section) ? `${head} at ${e.offset}, ${e.len} B` : `${head}, ${e.len} B`;
};

const DevicePatch = () => {
  const dash = useDashboard();
  const imperfect = dash.poll('imperfect');
  const patches = dash.poll('patches');
  const allowed = () => imperfect()?.allowed === true;

  const [pSection, setPSection] = createSignal(String(PatchSection.Device));
  const [pCfg, setPCfg] = createSignal(0);
  const [pIndex, setPIndex] = createSignal(0);
  const [pOff, setPOff] = createSignal(0);
  const [pBytes, setPBytes] = createSignal('');
  const cmd = createCommand(() => dash.refreshPoll('patches'));

  const psection = () => Number(pSection()) as PatchSection;
  const entries = () => patches()?.entries ?? ([] as PatchInfo[]);

  const setPatch = () => {
    const bytes = parseHex(pBytes());
    if (bytes === null || bytes.length === 0) {
      cmd.run(() => Promise.reject(new Error('Enter the bytes to write, in hex.')));
      return;
    }
    cmd.run(() => dash.link()!.setPatch(psection(), pCfg(), pIndex(), usesOffset(psection()) ? pOff() : 0, bytes));
  };

  const removeOne = (e: PatchInfo) =>
    cmd.run(() => dash.link()!.removePatch(e.section ?? PatchSection.Device, e.cfg, e.index, e.offset));

  const applied = () => patches()?.applied === true;
  const pending = () => patches()?.pending === true;
  const refused = () => patches()?.refused === true;

  // The box ignores Apply when the clone already serves the set, or the set was refused and is unchanged,
  // so the button says why.
  const applyWhy = (): string | null => {
    if (!allowed()) return "Applying needs imperfect clones, on Device's Options tab.";
    if (refused()) return 'This set failed a check. Change it, then apply.';
    if (entries().length === 0 && !applied()) return 'Nothing stored to apply.';
    if (!pending()) return 'The clone already carries this set.';
    return null;
  };

  // Clear all stays enabled while anything is stored, applied or refused.
  const clearable = () => entries().length > 0 || applied() || refused();

  // Refused sets and sets waiting on the opt-in get a callout instead.
  const stateLine = (): string | null => {
    if (refused() || !allowed()) return null;
    if (applied() && !pending()) return 'The clone carries this set.';
    if (applied() && entries().length === 0) return 'The clone still carries the removed patches. Apply or Clear all removes them.';
    if (applied()) return 'The clone carries an earlier version of this set. Apply to update it.';
    if (pending()) return 'Not on the clone yet. Apply to put it on.';
    return null;
  };

  const applyPatches = () => cmd.run(() => dash.link()!.applyPatch());
  const clearAll = () => cmd.run(() => dash.link()!.clearPatch());

  return (
    <Show when={dash.status() === 'connected'}>
      <Panel id="descriptor-patches" title="Descriptor patches">
        <div class="labelled">
          <span class="field-l">Descriptor</span>
          <Select label="Descriptor" value={pSection()} onChange={setPSection} options={SECTION_OPTIONS} />
        </div>
        <p class="mut">{SECTION_BLURB[psection()]}</p>

        <div class="fields">
          <Show when={usesCfg(psection())}>
            <div class="fw-s">
              <NumberInput label="Configuration index" value={pCfg()} min={0} max={255} precision={0} onChange={(v) => setPCfg(v ?? 0)} />
            </div>
          </Show>
          <Show when={usesIndex(psection())}>
            <div class="fw-s">
              <NumberInput
                label={psection() === PatchSection.String ? 'String index' : 'Interface'}
                value={pIndex()}
                min={0}
                max={255}
                precision={0}
                onChange={(v) => setPIndex(v ?? 0)}
              />
            </div>
          </Show>
          <Show when={usesOffset(psection())}>
            <div class="fw-s">
              <NumberInput label="Offset" value={pOff()} min={0} max={65534} precision={0} onChange={(v) => setPOff(v ?? 0)} />
            </div>
          </Show>
          <div class="grow">
            <TextField label="Bytes (hex)" value={pBytes()} onInput={setPBytes} placeholder="e.g. 00 03" />
          </div>
        </div>

        <div class="acts">
          <Button variant="primary" disabled={cmd.busy()} onClick={setPatch}>
            Set patch
          </Button>
          <Button
            variant="secondary"
            disabled={cmd.busy() || applyWhy() !== null}
            title={applyWhy() ?? 'Re-clone with the stored set'}
            onClick={applyPatches}
          >
            Apply
          </Button>
          <Button variant="secondary" disabled={cmd.busy() || !clearable()} onClick={clearAll}>
            Clear all
          </Button>
        </div>
        <Show when={!allowed()}>
          <div class="callout callout--info">
            A patch is stored now and applied once you allow <A href="/dashboard#imperfect-clone">imperfect clones</A> on Device's Options tab.
          </div>
        </Show>
        <Show when={patches()?.tableFull}>
          <div class="callout callout--warning">
            The box refused the last patch: it holds {PATCHES_MAX} patches and {PATCH_POOL} bytes of patch
            data per device. Remove or shorten one, then set it again.
          </div>
        </Show>
        <Show when={cmd.error()}>
          <div class="callout callout--danger" role="alert">
            {cmd.error()}
          </div>
        </Show>

        <p class="sublabel">State</p>
        <div class="chips">
          <Chip variant={applied() ? 'success' : 'neutral'}>{applied() ? 'Applied' : 'Not applied'}</Chip>
          <Show when={pending() && !refused()}>
            <Chip variant="info">Pending</Chip>
          </Show>
          <Show when={refused()}>
            <Chip variant="warning">Refused</Chip>
          </Show>
        </div>
        <Show when={stateLine()}>
          <p class="mut">{stateLine()}</p>
        </Show>
        <Show when={refused()}>
          <div class="callout callout--warning">
            This set failed a check, so the clone runs without it. Device's Log tab names the check.
            Change the set and apply, or clear it.
          </div>
        </Show>

        <p class="sublabel">
          Stored <span data-search-skip>({entries().length}/{PATCHES_MAX})</span>
        </p>
        <Show
          when={entries().length > 0}
          fallback={<p class="mut">{applied() ? 'Nothing stored.' : 'Nothing patched.'}</p>}
        >
          <div class="chips">
            <Index each={entries()}>
              {(e) => (
                <Chip variant="info" onRemove={() => removeOne(e())}>
                  {describe(e())}
                </Chip>
              )}
            </Index>
          </div>
        </Show>
      </Panel>
    </Show>
  );
};

export default DevicePatch;
