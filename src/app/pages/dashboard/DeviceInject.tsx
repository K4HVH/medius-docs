// Tracks every hold to release it on unmount: a hold whose pointerup never arrives (tab switch, drag
// off the button, navigation) otherwise stays on the game PC.

import { Index, Show, createEffect, createMemo, createSignal, on, onCleanup, untrack } from 'solid-js';
import { Button } from '../../../components/inputs/Button';
import { Checkbox } from '../../../components/inputs/Checkbox';
import { NumberInput } from '../../../components/inputs/NumberInput';
import {
  type NamedUsage,
  type Usage,
  Action,
  INJ_BTN,
  INJ_KEY,
  INJ_MEDIA,
  KEYS,
  KEY_LIGHT,
  MEDIA,
  PAD_AXIS,
  PAD_BTN,
  PAD_MOTION,
  PAD_OUT,
  PAD_TOUCH,
  PadAxis,
  PadOut,
  isPadClass,
  isPadMotor,
  isPadTrigger,
  outputKind,
  usageName,
} from '../../../dashboard/protocol';
import { useDashboard } from './context';
import { Dpad } from './Dpad';
import { KeyLights, PadEffects, PadLights, PadMotionBars, PadMotors, PadSticks, PadTouchpad, PadTriggers } from './PadInject';
import { type Setting, createPadValues, fingerAt, isMove, settingKey, settingText } from './padValues';
import { createPad } from './pads';
import { createDrag, whilePressed } from './press';
import { createRefused } from './refused';
import { UsageChips, UsagePicker, offered, type PickerClass } from './UsagePicker';
import { Panel, Panels, Stack } from '../../shell/Panel';

// A usage being overridden, and which way.
interface Hold extends Usage {
  action: Action.Press | Action.ForceRelease;
}

const key = (u: Usage) => `${u.cls}:${u.id}`;

const DeviceInject = () => {
  const dash = useDashboard();
  const health = () => dash.health();
  // Both flags, because a configured clone may have no mouse collection; the box then drops
  // motion and button commands with no error.
  const mouseReady = () => health()?.cloneConfigured === true && health()?.mouseAttached === true;
  const kbdReady = () => health()?.kbdAttached === true;

  // Every declared button (RESP(CAPS) n_buttons): injecting one the mouse declares but never wires
  // is descriptor-faithful.
  const caps = dash.poll('caps');
  const pad = createPad(caps, health);
  const buttons = pad.buttons;
  const classes = (): PickerClass[] => [
    ...(pad.offersMouse() ? [{ value: INJ_BTN, label: 'Button', table: buttons() }] : []),
    ...(pad.offersKeyboard()
      ? [
          { value: INJ_KEY, label: 'Key', table: KEYS },
          { value: INJ_MEDIA, label: 'Media', table: MEDIA },
        ]
      : []),
    ...(padOn() ? pad.classes([PAD_BTN, PAD_TOUCH]) : []),
  ];

  const [step, setStep] = createSignal(20);
  const [detents, setDetents] = createSignal(1);
  const [pans, setPans] = createSignal(1);
  // With riding on, a move waits to ride native motion. Bypass emits it on the box's next mouse report,
  // unspread and unrendered.
  const [bypass, setBypass] = createSignal(false);
  const [picked, setPick] = createSignal<Usage>({ cls: INJ_BTN, id: 0 });
  const pick = (): Usage => offered(classes(), picked());
  const [holds, setHolds] = createSignal<Hold[]>([]);
  const [moved, setMoved] = createSignal({ dx: 0, dy: 0 });
  const { actedIn, report, clear, Refused } = createRefused(
    [
      'cursor', 'any-input', 'inject-buttons', 'inject-held', 'inject-wheel', 'inject-pan',
      'pad-sticks', 'pad-buttons', 'pad-triggers', 'pad-touch', 'pad-motion', 'pad-motors',
      'pad-effects', 'pad-lights', 'key-lights',
    ],
    'any-input',
  );
  const [dropped, setDropped] = createSignal<'all' | 'pad' | null>(null);

  const link = () => dash.link();

  const attempt = async (sent: Promise<unknown> | undefined): Promise<boolean> => {
    try {
      await sent;
      clear();
      return true;
    } catch (e) {
      report(e);
      return false;
    }
  };
  const send = (cls: number, id: number, action: Action) => attempt(link()?.inject(cls, id, action));

  // Set by each new hold: the polled health can be older than it, so the next read says nothing about it.
  let fresh = false;
  const holding = (k: string) => {
    fresh = true;
    suspects?.delete(k);
    setDropped(null);
  };
  const values = createPadValues((s: Setting) => {
    if (isMove(s) ? s.values.some((v) => v !== 0) : s.value) holding(settingKey(s));
    return attempt(isMove(s) ? link()?.movePad(s) : link()?.output(s));
  });

  const drop = (u: Usage) => setHolds((prev) => prev.filter((h) => key(h) !== key(u)));

  // Recorded before the send resolves and undone on failure, so a click faster than the round trip
  // still finds its hold at pointerup.
  const hold = (u: Usage, action: Action.Press | Action.ForceRelease) => {
    holding(key(u));
    setHolds((prev) => [...prev.filter((h) => key(h) !== key(u)), { ...u, action }]);
    void send(u.cls, u.id, action).then((ok) => {
      if (!ok) drop(u);
    });
  };

  // A finger lands where its position was last sent, so this page's goes first.
  const press = (u: Usage) => {
    if (u.cls === PAD_TOUCH) values.setNow(fingerAt(u.id, values.finger(u.id)));
    hold(u, Action.Press);
  };

  const release = (u: Usage) => {
    drop(u);
    void send(u.cls, u.id, Action.SoftRelease);
  };

  const letGo = (k: string) => {
    const h = holds().find((x) => key(x) === k);
    if (h) release(h);
    else values.letGoOf(k);
  };

  // Soft-release per usage: a RESET would also drop every lock, the catch subscription and the clip.
  const releaseAll = () => {
    const held = holds();
    setHolds([]);
    for (const h of held) void send(h.cls, h.id, Action.SoftRelease);
    values.letGo(() => true);
  };

  onCleanup(releaseAll);

  const heldItems = createMemo(() => [
    ...holds().map((h) => ({
      key: key(h),
      text: `${usageName(h.cls, h.id, pad.kind())}${h.action === Action.ForceRelease ? ' (masked)' : ''}`,
    })),
    ...values.list().map((s) => ({ key: settingKey(s), text: settingText(s, pad) })),
  ]);
  const anyHeld = () => heldItems().length > 0;

  // The box lets go of a pad that disconnects from its dongle, and of everything after 1 s of control-link
  // silence. Only true to false counts for each.
  // `padOn` turns off after the holds are dropped, because the panels let go of theirs as they leave.
  const [padOn, setPadOn] = createSignal(health()?.padAttached === true);
  let sawActive = false;
  // A release between two health reads shows only as STATS `session` moving. What is listed as it moves waits as
  // `suspects` for the next health read, which tells a pad that left from a release of everything.
  const stats = dash.poll('stats');
  let session: number | undefined;
  let suspects: Set<string> | null = null;
  // Health showed a release first, so the move that counts it says nothing about what was pressed since.
  let noticed = false;
  createEffect(() => {
    const now = stats()?.session;
    if (now === undefined) return;
    if (session !== undefined && now !== session && !noticed) suspects = new Set(untrack(heldItems).map((i) => i.key));
    noticed = false;
    session = now;
  });
  createEffect(
    on(
      dash.clears,
      () => {
        setHolds([]);
        values.forget(() => true);
        setDropped(null);
        sawActive = false;
        suspects = null;
        session = undefined;
      },
      { defer: true },
    ),
  );
  createEffect(
    on(health, (h) => {
      if (!h) return;
      if (!h.padAttached && padOn()) {
        const kept = holds().filter((x) => !isPadClass(x.cls));
        if (kept.length < holds().length || values.any(isPadClass)) {
          setDropped('pad');
          noticed = !suspects;
          suspects = null;
        }
        setHolds(kept);
        values.forget(isPadClass);
      }
      setPadOn(h.padAttached);
      const gone = heldItems().filter((i) => suspects?.has(i.key));
      suspects = null;
      if (gone.length) {
        // One pressed between the box's release and the read of its count is still down there.
        gone.forEach((i) => letGo(i.key));
        setDropped('all');
      }
      const settled = !fresh;
      fresh = false;
      if (h.injectionActive) sawActive = true;
      else if (sawActive && settled) {
        sawActive = false;
        if (anyHeld()) {
          setHolds([]);
          values.forget(() => true);
          setDropped('all');
          noticed = true;
        }
      }
    }),
  );

  const heldNow = (u: Usage) => holds().some((h) => key(h) === key(u));
  // Latched at the press, so a usage that changes under a held pointer still releases the pressed one.
  const holdWhilePressed = (usage: () => Usage) => {
    let pressed: Usage;
    return whilePressed(
      () => press((pressed = usage())),
      () => {
        if (heldNow(pressed)) release(pressed);
      },
    );
  };
  const holdPicked = holdWhilePressed(pick);
  const HoldButton = (p: { cls: number; button: NamedUsage }) => {
    const press = holdWhilePressed(() => ({ cls: p.cls, id: p.button.id }));
    return (
      <Button variant="secondary" {...press}>
        {p.button.name}
      </Button>
    );
  };

  // One delta per delivered move: the box accumulates and paces, so splitting coalesced points only
  // adds frames.
  const cursor = createDrag({
    begin: () => setMoved({ dx: 0, dy: 0 }),
    move: (dx, dy) => {
      const was = moved();
      if (dx === was.dx && dy === was.dy) return;
      setMoved({ dx, dy });
      void moveCursor(dx - was.dx, dy - was.dy);
    },
    end: () => {},
  });

  // Every other send clears a refusal when it lands, and shows one when refused.
  const settle = (p: Promise<unknown> | undefined) => p?.then(clear, report);

  // The total the pad and the arrows have sent, shown between the arrows.
  const [sent, setSent] = createSignal({ x: 0, y: 0 });
  const moveCursor = (dx: number, dy: number) =>
    settle(
      (bypass() ? link()?.moveRelNow(dx, dy) : link()?.moveRel(dx, dy))?.then(() =>
        setSent((t) => ({ x: t.x + dx, y: t.y + dy })),
      ),
    );

  const scroll = (dz: number) => settle(bypass() ? link()?.wheelNow(dz) : link()?.wheel(dz));

  const panScroll = (dpan: number) => settle(bypass() ? link()?.panNow(dpan) : link()?.pan(dpan));

  const pickName = () => usageName(pick().cls, pick().id, pad.kind());

  const panel = { pad, values, Refused };
  const padReady = () => pad.cloned() && padOn();
  const has = (cls: number, takes = (_cls: number, _id: number) => true) =>
    (cls === KEY_LIGHT ? kbdReady() : padReady()) && pad.ids(cls).some((id) => takes(cls, id));

  return (
    <Show when={dash.status() === 'connected'}>
      <div onPointerDown={actedIn} onKeyDown={actedIn} onClick={actedIn}>
        <Panels>
          <Stack>
            <Show when={pad.cloned() && !padReady()}>
              <Panel id="pad-off" title="Game pad" transient>
                <p class="mut">No pad connected. Turn the pad on to use its controls.</p>
              </Panel>
            </Show>

            <Show when={has(PAD_AXIS, (_, id) => id < PadAxis.LeftTrigger)}>
              <PadSticks {...panel} />
            </Show>

            <Show when={pad.offersMouse()}>
              <Panel id="cursor" title="Cursor">
                <Show when={mouseReady()} fallback={<p class="mut">No mouse cloned.</p>}>
                  <div
                    class="drag-pad"
                    classList={{ on: cursor.dragging() }}
                    {...cursor.handlers}
                    role="application"
                    aria-label="Cursor drag pad. The buttons below move by a fixed step."
                  >
                    <span class="caps">
                      <Show when={cursor.dragging()} fallback="Drag to move the cursor">
                        {moved().dx}, {moved().dy}
                      </Show>
                    </span>
                  </div>
                  <div class="nudge">
                    <Dpad verb="Move" on={(dx, dy) => ({ onClick: () => void moveCursor(dx * step(), dy * step()) })}>
                      {sent().x}, {sent().y}
                    </Dpad>
                    <div class="nudge-c">
                      <div class="fw-s">
                        <NumberInput
                          label="Step"
                          value={step()}
                          min={1}
                          max={32767}
                          precision={0}
                          onChange={(v) => setStep(v ?? 1)}
                        />
                      </div>
                      <Checkbox label="Bypass movement riding" checked={bypass()} onChange={setBypass} />
                      <div class="acts">
                        <Button variant="secondary" onClick={() => void settle(link()?.flushMotion())}>
                          Send held motion
                        </Button>
                        <Button variant="secondary" onClick={() => void settle(link()?.discardMotion())}>
                          Drop held motion
                        </Button>
                      </div>
                    </div>
                  </div>
                </Show>
                <Refused panel="cursor" />
              </Panel>
            </Show>

            <Show when={classes().length > 0}>
              <Panel id="any-input" title="Any input">
                <Show when={kbdReady() || mouseReady() || padReady()} fallback={<p class="mut">Nothing cloned to inject into.</p>}>
                  <Show when={!kbdReady() && pad.offersKeyboard()}>
                    <p class="mut">No keyboard attached: the box discards keys and media.</p>
                  </Show>
                  <UsagePicker name="inject-usage" classes={classes()} value={pick()} onChange={setPick} />
                  <div class="acts">
                    <Button variant="secondary" {...holdPicked}>
                      Hold {pickName()}
                    </Button>
                    <Button variant="primary" onClick={() => press(pick())}>
                      Press
                    </Button>
                    <Button variant="secondary" onClick={() => hold(pick(), Action.ForceRelease)}>
                      Mask
                    </Button>
                    <Button variant="secondary" onClick={() => release(pick())}>
                      Release
                    </Button>
                  </div>
                </Show>
                <Refused panel="any-input" />
              </Panel>
            </Show>

            <Show when={has(PAD_MOTION)}>
              <PadMotionBars {...panel} />
            </Show>
            <Show when={has(PAD_OUT, (cls, id) => outputKind(cls, id) === 'effect')}>
              <PadEffects {...panel} />
            </Show>
          </Stack>

          <Stack>
            <Show when={has(PAD_BTN)}>
              <Panel id="pad-buttons" title="Pad buttons" transient>
                <div class="acts">
                  <Index each={pad.table(PAD_BTN)}>{(b) => <HoldButton cls={PAD_BTN} button={b()} />}</Index>
                </div>
                <Refused panel="pad-buttons" />
              </Panel>
            </Show>
            <Show when={mouseReady()}>
              <Panel id="inject-buttons" title="Buttons">
                <div class="acts">
                  <Index each={buttons()}>{(b) => <HoldButton cls={INJ_BTN} button={b()} />}</Index>
                </div>
                <Refused panel="inject-buttons" />
              </Panel>
            </Show>

            <Panel
              id="inject-held"
              title="Held"
              aside={
                <Button
                  variant="subtle"
                  style={{ visibility: anyHeld() ? 'visible' : 'hidden' }}
                  onClick={releaseAll}
                >
                  Release all
                </Button>
              }
            >
              <Show when={dropped()}>
                <div class="callout callout--warning">
                  <Show
                    when={dropped() === 'pad'}
                    fallback="The box let go of everything this page held: the device was unplugged, or the page sent nothing for 1 s (a background tab can cause this)."
                  >
                    The pad disconnected, so the box let go of everything held on it.
                  </Show>
                </div>
              </Show>
              <div classList={{ 'held-two': pad.cloned() }}>
                <Show
                  when={anyHeld()}
                  fallback={
                    <p class="mut held-none" data-search-skip>
                      Nothing held.
                    </p>
                  }
                >
                  <UsageChips
                    items={heldItems()}
                    variant="warning"
                    onRemove={letGo}
                  />
                </Show>
              </div>
              <Refused panel="inject-held" />
            </Panel>

            <Show when={has(PAD_AXIS, isPadTrigger)}>
              <PadTriggers {...panel} />
            </Show>
            <Show when={has(PAD_TOUCH)}>
              <PadTouchpad
                {...panel}
                down={(id) => holds().some((h) => h.cls === PAD_TOUCH && h.id === id && h.action === Action.Press)}
                press={(id) => hold({ cls: PAD_TOUCH, id }, Action.Press)}
                lift={(id) => release({ cls: PAD_TOUCH, id })}
              />
            </Show>
            <Show when={has(PAD_OUT, isPadMotor)}>
              <PadMotors {...panel} />
            </Show>
            <Show when={has(PAD_OUT, (_, id) => id >= PadOut.LightColour)}>
              <PadLights {...panel} />
            </Show>
            <Show when={has(KEY_LIGHT)}>
              <KeyLights {...panel} />
            </Show>

            <Show when={mouseReady()}>
              <Panel id="inject-wheel" title="Wheel">
                <div class="acts">
                  <div class="fw-s">
                    <NumberInput
                      label="Detents"
                      value={detents()}
                      min={1}
                      max={32767}
                      precision={0}
                      onChange={(v) => setDetents(v ?? 1)}
                    />
                  </div>
                  <Button variant="secondary" onClick={() => void scroll(detents())}>
                    Scroll up
                  </Button>
                  <Button variant="secondary" onClick={() => void scroll(-detents())}>
                    Scroll down
                  </Button>
                </div>
                <Refused panel="inject-wheel" />
              </Panel>

              <Panel id="inject-pan" title="Pan">
                <div class="acts">
                  <div class="fw-s">
                    <NumberInput
                      label="Detents"
                      value={pans()}
                      min={1}
                      max={32767}
                      precision={0}
                      onChange={(v) => setPans(v ?? 1)}
                    />
                  </div>
                  <Button variant="secondary" onClick={() => void panScroll(-pans())}>
                    Pan left
                  </Button>
                  <Button variant="secondary" onClick={() => void panScroll(pans())}>
                    Pan right
                  </Button>
                </div>
                <Refused panel="inject-pan" />
              </Panel>
            </Show>
          </Stack>
        </Panels>
      </div>
    </Show>
  );
};

export default DeviceInject;
