// The pad controls against the dev server's box, which reads the bytes the page's encoders build.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, within } from '@solidjs/testing-library';
import { MemoryRouter, Route } from '@solidjs/router';
import type { Component, JSX } from 'solid-js';
import {
  Action,
  CATCH_ID_ANY,
  type Caps,
  ClipOp,
  ClockDomain,
  DeviceKind,
  Direction,
  FrameType,
  INJ_BTN,
  INJ_KEY,
  KEY_LIGHT,
  LockClass,
  MOTION_FIRST_FINGER,
  MOTION_LEFT_STICK,
  MOTION_RIGHT_TRIGGER,
  NO_PAD,
  PAD_AXIS,
  PAD_BTN,
  PAD_OUT,
  PAD_TOUCH,
  PROTO_VER,
  PadAxis,
  PadKind,
  PadOut,
  TF_UNIT,
  TransformOp,
  type PadCaps,
  type ClipEntry,
} from '../../src/dashboard/protocol';
import type { BoxState } from '../../src/dev/boxState';

const mock = vi.hoisted(() => ({
  box: null as unknown,
  caps: null as unknown,
  appended: [] as unknown[],
  lose: 0,
  configured: true,
  poll: () => {},
  events: (_e: unknown[]) => {},
}));
const box = () => mock.box as BoxState;

vi.mock('../../src/app/pages/dashboard/context', async () => {
  const { createSignal } = await import('solid-js');
  const { SerialLink } = await import('../../src/dashboard/serial');
  const { DeviceKind, FrameDecoder, PROTO_VER, hasKeyboard, hasMouse } = await import('../../src/dashboard/protocol');
  const [polls, setPolls] = createSignal(0);
  const [events, setEvents] = createSignal<unknown[]>([]);
  mock.poll = () => setPolls((n) => n + 1);
  mock.events = setEvents;
  const state = () => (polls(), box());
  const VALUES: Record<string, () => unknown> = {
    // A new object on each poll, as the box's reply is.
    caps: () => (polls(), { ...(mock.caps as Caps) }),
    deviceInfo: () => ({ vid: 0x044f, pid: 0xb660, bcdDevice: 0, bcdUsb: 0x0200, hasSerial: false, hasBos: false, kind: DeviceKind.Pad, product: 'Pad' }),
    locks: () => state().locks(),
    transforms: () => state().transforms(),
    clip: () => state().clip(),
    clipTriggers: () => state().clipTriggers(),
    catch: () => state().catchState({ offsetUs: 0, ratePpb: 0, delayUs: 0, ageMs: 0 }),
    imperfect: () => ({ allowed: true, overCapacity: false, cloneImperfect: false }),
  };
  const link = Object.assign(new SerialLink({} as SerialPort), {
    send: async (frame: Uint8Array) => {
      if (mock.lose-- > 0) throw new Error('write failed');
      new FrameDecoder().feed(frame, (f) => box().apply(f.ty, f.payload));
    },
    queryCatch: async () => VALUES.catch(),
    clipAppend: async (entries: unknown[]) => void mock.appended.push(...entries),
  });
  return {
    NEW_BOX: 'new',
    useBoxes: () => ({ select: () => {} }),
    useDashboard: () => ({
      status: () => 'connected',
      updateOnly: () => false,
      version: () => ({ protoVer: PROTO_VER, fwMajor: 3, fwMinor: 6, fwPatch: 0, mac: [], name: '' }),
      health: () => ({ linkUp: true, mouseAttached: hasMouse(VALUES.caps() as Caps), cloneConfigured: mock.configured, kbdAttached: hasKeyboard(VALUES.caps() as Caps), ...state().health() }),
      identifying: () => false,
      deviceLog: () => [],
      deviceLogAdded: () => 0,
      link: () => link,
      poll: (key: string) => () => VALUES[key]?.() ?? null,
      pollUnreadable: () => () => false,
      refreshPoll: () => mock.poll(),
      clearAll: async () => {},
      clears: () => 0,
      inputEvents: events,
      inputEventsAdded: () => events().length,
      clearInputEvents: () => setEvents([]),
    }),
  };
});
vi.mock('@solidjs/router', async (original) => ({
  ...(await original<object>()),
  A: (p: { children?: JSX.Element }) => <a>{p.children}</a>,
}));

import { BoxState as Box } from '../../src/dev/boxState';
import Control from '../../src/app/pages/dashboard/Control';
import Device from '../../src/app/pages/dashboard/Device';
import DeviceCatch from '../../src/app/pages/dashboard/DeviceEventCatch';
import DeviceClip from '../../src/app/pages/dashboard/DeviceClip';
import DeviceInject from '../../src/app/pages/dashboard/DeviceInject';
import DeviceLock from '../../src/app/pages/dashboard/DeviceLock';
import DeviceTransform from '../../src/app/pages/dashboard/DeviceTransform';

const DUALSENSE: PadCaps = { kind: PadKind.DualSense, buttons: 0x10ffffn, axes: 0x3f, motion: 0x3f, touch: 0x3, out: 0x7f3 };
const XBOX: PadCaps = { kind: PadKind.Gip, buttons: 0x7fffn, axes: 0x3f, motion: 0, touch: 0, out: 0x80f };
const NUMBERED: PadCaps = { kind: PadKind.Generic, buttons: 0xfff_0000_7800n, axes: 0x0f, motion: 0, touch: 0, out: 0 };

const STEAM: PadCaps = { kind: PadKind.Steam, buttons: 0x037fffn, axes: 0x33, motion: 0x3f, touch: 0x3, out: 0x30 };
const PEDALS: PadCaps = { kind: PadKind.Generic, buttons: 0n, axes: 0x07, motion: 0, touch: 0, out: 0 };
const HANDBRAKE: PadCaps = { kind: PadKind.Generic, buttons: 1n << 32n, axes: 0x01, motion: 0, touch: 0, out: 0 };

const clone = (pad: PadCaps, nButtons = 0, keyLights = 0n) => {
  const caps: Caps = {
    mouse: { nButtons, hasX: false, hasY: false, hasWheel: false, hasPan: false, hasReportId: false, nHid: 1 },
    keyboard: { nKeys: keyLights ? 6 : 0, nkro: false, hasConsumer: false, hasSystem: false, hasReportId: false },
    mouseChangeDriven: false,
    kbdChangeDriven: false,
    pad,
    keyLights,
  };
  mock.caps = caps;
  mock.box = new Box(caps);
};

const settle = () => new Promise((r) => setTimeout(r, 0));
const moved = () => [...box().moved];
const outputs = () => [...box().outputs];
const panel = (c: HTMLElement, id: string) => c.querySelector<HTMLElement>(`#${id}`)!;
const chips = (el: HTMLElement) => [...el.querySelectorAll('.chip__label')].map((e) => e.textContent);
// A dropdown's options exist only while it is open.
const list = async (el: HTMLElement, label: string) => {
  fireEvent.click(within(el).getByRole('button', { name: new RegExp(`^${label}`) }));
  await settle();
  return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
};
const names = (options: HTMLElement[]) => options.map((o) => o.textContent);
const pick = async (el: HTMLElement, label: string, option: string) => {
  fireEvent.click((await list(el, label)).find((o) => o.textContent === option)!);
  await settle();
};
const click = async (el: HTMLElement, name: string | RegExp) => {
  fireEvent.click(within(el).getByRole('button', { name }));
  await settle();
};

beforeEach(() => {
  HTMLElement.prototype.setPointerCapture = () => {};
  clone(DUALSENSE);
});
afterEach(() => {
  cleanup();
  mock.appended = [];
  mock.lose = 0;
  mock.configured = true;
  mock.events([]);
});

const drag = (el: HTMLElement, x: number, y: number) => {
  fireEvent.pointerDown(el, { pointerId: 1, buttons: 1, clientX: 30, clientY: 30 });
  fireEvent.pointerMove(el, { pointerId: 1, buttons: 1, clientX: 30 + x, clientY: 30 + y });
};

describe('pad injection', () => {
  const stick = (c: HTMLElement) => panel(c, 'pad-sticks').querySelector<HTMLElement>('.drag-pad')!;

  it('pushes a stick by the travel from where the pointer went down, and lets go with the pointer', async () => {
    const { container } = render(() => <DeviceInject />);
    fireEvent.pointerDown(stick(container), { pointerId: 1, buttons: 1, clientX: 200, clientY: 10 });
    await settle();
    expect(moved()).toEqual([]);
    fireEvent.pointerMove(stick(container), { pointerId: 1, buttons: 1, clientX: 240, clientY: -10 });
    await settle();
    expect(moved()).toEqual([[MOTION_LEFT_STICK, [16384, -8192]]]);
    expect(chips(panel(container, 'inject-held'))).toEqual(['Left stick 50%, -25%']);
    fireEvent.pointerUp(stick(container), { pointerId: 1 });
    await settle();
    expect(moved()).toEqual([[MOTION_LEFT_STICK, [0, 0]]]);
  });

  it.each([
    ['the window loses focus', () => fireEvent.blur(window)],
    ['the page closes', () => cleanup()],
  ])('lets go of a stick when %s', async (_, leave) => {
    const { container } = render(() => <DeviceInject />);
    drag(stick(container), 80, 0);
    await settle();
    expect(moved()).toEqual([[MOTION_LEFT_STICK, [32767, 0]]]);
    leave();
    await settle();
    expect(moved()).toEqual([[MOTION_LEFT_STICK, [0, 0]]]);
  });

  it('lets go of a value sent after one that failed', async () => {
    const { container } = render(() => <DeviceInject />);
    mock.lose = 1;
    drag(stick(container), 40, 0);
    fireEvent.pointerMove(stick(container), { pointerId: 1, buttons: 1, clientX: 110, clientY: 30 });
    await settle();
    expect(moved()).toEqual([[MOTION_LEFT_STICK, [32767, 0]]]);
    fireEvent.pointerUp(stick(container), { pointerId: 1 });
    await settle();
    expect(moved()).toEqual([[MOTION_LEFT_STICK, [0, 0]]]);
  });

  it('keeps a stick held on request, until Release', async () => {
    const { container } = render(() => <DeviceInject />);
    const sticks = panel(container, 'pad-sticks');
    fireEvent.click(within(sticks).getByRole('checkbox', { name: 'Keep held' }));
    drag(stick(container), 80, 0);
    fireEvent.pointerUp(stick(container), { pointerId: 1 });
    await settle();
    expect(moved()).toEqual([[MOTION_LEFT_STICK, [32767, 0]]]);
    await click(sticks, 'Release');
    expect(moved()).toEqual([[MOTION_LEFT_STICK, [0, 0]]]);
  });

  it('says the pad disconnected, and takes its controls away', async () => {
    const { container } = render(() => <DeviceInject />);
    drag(stick(container), 80, 0);
    await settle();
    box().disconnectPad();
    mock.poll();
    await settle();
    expect(panel(container, 'pad-sticks')).toBeNull();
    expect(panel(container, 'pad-off').textContent).toContain('No controller connected.');
    expect(panel(container, 'inject-held').textContent).toContain('because it disconnected');
    expect(chips(panel(container, 'inject-held'))).toEqual([]);
  });

  it('offers any input on the pad only while it is connected', async () => {
    clone(DUALSENSE, 5);
    const { container } = render(() => <DeviceInject />);
    const classes = () => within(within(panel(container, 'any-input')).getByRole('radiogroup', { name: 'Class' })).getAllByRole('radio').map((r) => r.textContent);
    expect(classes()).toEqual(['Button', 'Controller button', 'Finger']);
    fireEvent.click(within(panel(container, 'any-input')).getByRole('radio', { name: 'Controller button' }));
    await click(panel(container, 'any-input'), 'Press');
    expect(chips(panel(container, 'inject-held'))).toEqual(['Cross']);
    box().disconnectPad();
    mock.poll();
    await settle();
    await click(panel(container, 'any-input'), 'Press');
    expect(chips(panel(container, 'inject-held'))).toEqual(['Left']);
    expect(box().usages()).toEqual([{ cls: INJ_BTN, id: 0 }]);
  });

  it.each([
    [DUALSENSE, ['Cross', 'Circle', 'Square', 'Triangle'], ['pad-motion', 'pad-touch', 'pad-motors', 'pad-triggers']],
    [XBOX, ['A', 'B', 'X', 'Y'], ['pad-motors', 'pad-triggers']],
    [NUMBERED, ['D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Button 1'], []],
  ])('names the buttons and offers the controls of pad %#', (pad, names, panels) => {
    clone(pad);
    const { container } = render(() => <DeviceInject />);
    const shown = within(panel(container, 'pad-buttons')).getAllByRole('button').map((b) => b.textContent);
    expect(shown.filter((n) => n && !n.startsWith('Copy')).slice(0, names.length)).toEqual(names);
    const here = ['pad-motion', 'pad-touch', 'pad-motors', 'pad-triggers'].filter((id) => panel(container, id));
    expect(here).toEqual(panels);
  });
});

describe('outputs', () => {
  it('sets a trigger effect as the box takes it, and gives it back to the game', async () => {
    const { container } = render(() => <DeviceInject />);
    const effects = panel(container, 'pad-effects');
    fireEvent.click(within(effects).getByRole('radio', { name: 'Weapon' }));
    await click(effects, 'Set');
    expect(outputs()).toEqual([[`${PAD_OUT}:${PadOut.EffectRight}`, [2, 3, 7, 5, 0]]]);
    expect(chips(panel(container, 'inject-held'))).toEqual(['Right trigger effect Weapon, zones 3 to 7, strength 5/8']);
    await click(effects, 'Release');
    expect(outputs()).toEqual([]);
  });

  it('keeps a light off once it is set off, until Release', async () => {
    const { container } = render(() => <DeviceInject />);
    const lights = panel(container, 'pad-lights');
    fireEvent.click(within(lights).getByRole('checkbox', { name: '1' }));
    fireEvent.click(within(lights).getByRole('checkbox', { name: '3' }));
    await settle();
    fireEvent.click(within(lights).getByRole('radio', { name: 'Off' }));
    await settle();
    expect(outputs()).toEqual([[`${PAD_OUT}:${PadOut.LightPlayer}`, [0b101]], [`${PAD_OUT}:${PadOut.LightMute}`, [0]]]);
    await click(lights, 'Release');
    expect(outputs()).toEqual([]);
  });

  it('turns off a light the game has lit', async () => {
    const { container } = render(() => <DeviceInject />);
    const lights = panel(container, 'pad-lights');
    await click(lights, 'Light colour off');
    await click(lights, 'Player lights off');
    expect(outputs()).toEqual([[`${PAD_OUT}:${PadOut.LightColour}`, [0, 0, 0]], [`${PAD_OUT}:${PadOut.LightPlayer}`, [0]]]);
  });

  it("lights a keyboard's lock lights, and only the ones it has", async () => {
    clone(NO_PAD, 0, 0b0110n);
    const { container } = render(() => <DeviceInject />);
    const lights = panel(container, 'key-lights');
    expect(within(lights).getAllByRole('radiogroup').map((g) => g.getAttribute('aria-label'))).toEqual(['Num Lock light', 'Caps Lock light']);
    fireEvent.click(within(within(lights).getByRole('radiogroup', { name: 'Caps Lock light' })).getByRole('radio', { name: 'On' }));
    await settle();
    expect(outputs()).toEqual([[`${KEY_LIGHT}:2`, [1]]]);
  });
});

describe('a button held on screen', () => {
  const CROSS = ['Cross', { cls: PAD_BTN, id: 0 }] as const;
  const SIXTH = ['Button 6', { cls: INJ_BTN, id: 5 }] as const;

  it.each([
    [...CROSS, 'pad-buttons', () => clone(DUALSENSE)],
    [...SIXTH, 'inject-buttons', () => clone(NO_PAD, 8)],
  ])('%s stays down across a poll, and comes up with the pointer', async (name, usage, id, plug) => {
    plug();
    const { container } = render(() => <DeviceInject />);
    fireEvent.pointerDown(within(panel(container, id)).getByRole('button', { name }));
    mock.poll();
    await settle();
    expect(box().usages()).toEqual([usage]);
    fireEvent.pointerUp(within(panel(container, id)).getByRole('button', { name }));
    await settle();
    expect(box().usages()).toEqual([]);
  });

  it('comes up when its panel goes away under the pointer', async () => {
    clone(NO_PAD, 8);
    const { container } = render(() => <DeviceInject />);
    fireEvent.pointerDown(within(panel(container, 'inject-buttons')).getByRole('button', { name: 'Left' }));
    await settle();
    expect(box().usages()).toEqual([{ cls: INJ_BTN, id: 0 }]);
    mock.configured = false;
    mock.poll();
    await settle();
    expect(panel(container, 'inject-buttons')).toBeNull();
    expect(box().usages()).toEqual([]);
  });
});

describe('the touchpad', () => {
  it('draws a finger where the box has it', async () => {
    const { container } = render(() => <DeviceInject />);
    const any = panel(container, 'any-input');
    const touch = panel(container, 'pad-touch');
    const dot = () => {
      const s = touch.querySelector<HTMLElement>('.drag-at')!.style;
      return [s.getPropertyValue('--x'), s.getPropertyValue('--y')];
    };
    fireEvent.click(within(any).getByText('Finger'));
    await click(any, 'Press');
    expect(box().usages()).toEqual([{ cls: PAD_TOUCH, id: 0 }]);
    const middle = `${(32768 / 65535 - 0.5) * 100}cqh`;
    expect(dot()).toEqual([middle.replace('cqh', 'cqw'), middle]);
    const [x] = within(touch).getAllByRole<HTMLInputElement>('spinbutton');
    expect(x.value).toBe('50');
    fireEvent.focus(x);
    fireEvent.input(x, { target: { value: '100' } });
    fireEvent.blur(x);
    await settle();
    expect(moved()).toEqual([[MOTION_FIRST_FINGER, [65535, 32768]]]);
    expect(dot()).toEqual(['50cqw', middle]);
  });

  it('puts a finger down where the page shows it, after the box forgot its position', async () => {
    const { container } = render(() => <DeviceInject />);
    const any = panel(container, 'any-input');
    const [x] = within(panel(container, 'pad-touch')).getAllByRole<HTMLInputElement>('spinbutton');
    fireEvent.focus(x);
    fireEvent.input(x, { target: { value: '80' } });
    fireEvent.blur(x);
    await settle();
    box().apply(FrameType.Reset, new Uint8Array([0]));
    fireEvent.click(within(any).getByText('Finger'));
    await click(any, 'Press');
    expect(moved()).toEqual([[MOTION_FIRST_FINGER, [52428, 32768]]]);
  });

  it('takes each step of a field in place, so a press on it ends with the pointer', async () => {
    const { container } = render(() => <DeviceInject />);
    const touch = panel(container, 'pad-touch');
    const [x] = within(touch).getAllByRole<HTMLInputElement>('spinbutton');
    for (const at of [51, 52]) {
      fireEvent.keyDown(x, { key: 'ArrowUp' });
      await settle();
      expect(moved()).toEqual([[MOTION_FIRST_FINGER, [Math.round((at / 100) * 65535), 32768]]]);
    }
    expect(x.isConnected).toBe(true);
    const zone = within(panel(container, 'pad-effects')).getByRole<HTMLInputElement>('spinbutton', { name: /First zone/ });
    fireEvent.keyDown(zone, { key: 'ArrowUp' });
    await settle();
    expect([zone.isConnected, zone.value]).toEqual([true, '4']);
  });

  it('leaves a finger where it is when its fields are only tabbed through', async () => {
    const { container } = render(() => <DeviceInject />);
    const touch = panel(container, 'pad-touch');
    const area = touch.querySelector<HTMLElement>('.drag-pad')!;
    area.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 300 }) as DOMRect;
    fireEvent.pointerDown(area, { pointerId: 1, buttons: 1, clientX: 100, clientY: 100 });
    await settle();
    expect(moved()).toEqual([[MOTION_FIRST_FINGER, [21845, 21845]]]);
    for (const field of within(touch).getAllByRole('spinbutton')) {
      fireEvent.focus(field);
      fireEvent.blur(field);
    }
    await settle();
    expect(moved()).toEqual([[MOTION_FIRST_FINGER, [21845, 21845]]]);
  });
});

describe('pad locks', () => {
  it('offers every control of the device, a finger\'s position and a light among them', async () => {
    const { container } = render(() => <DeviceLock />);
    const classes = await list(container, 'Class');
    expect(names(classes)).toEqual(['Stick or trigger', 'Controller button', 'Motion sensor', 'Finger', 'Controller output']);
    fireEvent.click(classes[3]);
    expect(names(await list(container, 'Control'))).toEqual([
      'Every finger', 'First finger', 'Second finger', 'First finger X', 'First finger Y', 'Second finger X', 'Second finger Y',
    ]);
    await pick(container, 'Class', 'Controller output');
    expect(names(await list(container, 'Control'))).toEqual([
      'Every controller output', 'Heavy motor', 'Light motor', 'Left haptic', 'Right haptic', 'Left trigger effect', 'Right trigger effect',
      'Light colour', 'Player lights', 'Mute light',
    ]);
    // Each control's directions that act: a finger's position and an output have no bearing, and a motor only goes up.
    const directions = async (cls: string, input: string) => {
      await pick(container, 'Class', cls);
      await pick(container, 'Control', input);
      return within(container).queryByRole('button', { name: /^Direction/ }) ? names(await list(container, 'Direction')) : [];
    };
    expect(await directions('Controller output', 'Heavy motor')).toEqual([]);
    const least = () => within(container).getByRole<HTMLInputElement>('slider', { name: 'Keep' }).min;
    expect(least()).toBe('0');
    expect(await directions('Finger', 'First finger X')).toEqual(['Both', 'Positive', 'Negative']);
    expect(least()).toBe('-255');
    expect(await directions('Finger', 'First finger')).toEqual(['Both', 'Press', 'Release']);
    expect(await directions('Stick or trigger', 'Left trigger')).toEqual(['Both', 'With injection', 'Against injection']);
    expect(await directions('Stick or trigger', 'Left stick X')).toEqual(['Both', 'Positive', 'Negative', 'With injection', 'Against injection']);
  });

  it('scales a stick, and lists it once', async () => {
    const { container } = render(() => <DeviceLock />);
    fireEvent.input(container.querySelector('input[type=range]')!, { target: { value: '40' } });
    await click(container, /^Apply/);
    expect(box().locks().entries).toEqual([
      { cls: LockClass.PadAxis, id: PadAxis.LeftX, direction: Direction.Both, scale: 40 },
    ]);
    expect(chips(container)).toEqual(['Left stick X at 40%']);
  });
});

describe('pad transforms', () => {
  const pair = async (c: HTMLElement, op: string, from: [string, string], to: [string, string]) => {
    fireEvent.click(within(c).getByRole('radio', { name: op }));
    await settle();
    await pick(c, 'From class', from[0]);
    await pick(c, 'From control', from[1]);
    await pick(c, 'To class', to[0]);
    await pick(c, 'To control', to[1]);
  };
  const fields = (c: HTMLElement) => within(c).queryAllByRole('spinbutton').map((f) => f.closest('.fw-s')!.querySelector('label')!.textContent);

  it('says so with nothing cloned, as Locks does', () => {
    clone(NO_PAD);
    const at = (Tab: Component) => {
      const { container } = render(() => <Tab />);
      const text = container.textContent;
      cleanup();
      return text;
    };
    expect(at(DeviceTransform)).toContain('Nothing cloned to transform.');
    expect(at(DeviceLock)).toContain('Nothing cloned to lock.');
  });

  it('offers a keyboard its keys and lights alone, and installs what it offers', async () => {
    clone(NO_PAD, 0, 0b1110n);
    const { container } = render(() => <DeviceTransform />);
    const classes = within(container).getAllByRole('radio').map((r) => r.textContent);
    expect(classes).toEqual(['Swap', 'Remap', 'Copy']);
    expect(names(await list(container, 'From class'))).toEqual(['Key', 'Keyboard light']);
    await click(container, 'Apply');
    expect(box().transforms().entries).toHaveLength(1);
  });

  it('swaps a control with any other', async () => {
    const { container } = render(() => <DeviceTransform />);
    await pick(container, 'From class', 'Stick or trigger');
    await pick(container, 'From control', 'Left trigger');
    expect(names(await list(container, 'With control'))).toEqual(['Left stick X', 'Left stick Y', 'Right stick X', 'Right stick Y', 'Right trigger']);
    await click(container, 'Apply');
    expect(box().transforms().entries).toEqual([
      { op: TransformOp.Swap, sclass: PAD_AXIS, sid: PadAxis.LeftTrigger, dclass: PAD_AXIS, did: PadAxis.RightTrigger, level: 0, amount: TF_UNIT },
    ]);
    expect(chips(container)).toEqual(['Swap Left trigger and Right trigger']);
    await pick(container, 'With class', 'Controller button');
    await pick(container, 'With control', 'L1');
    expect(fields(container)).toEqual(['Level (%)', 'Value (%)']);
    await click(container, 'Apply');
    expect(box().transforms().entries[1]).toEqual({
      op: TransformOp.Swap, sclass: PAD_AXIS, sid: PadAxis.LeftTrigger, dclass: PAD_BTN, did: 9, level: 32768, amount: 65535,
    });
  });

  it.each([
    [['Controller button', 'Cross'], ['Controller button', 'Circle'], [], [PAD_BTN, 0, PAD_BTN, 1, 0, 0], 'Cross to Circle'],
    [['Stick or trigger', 'Left stick X'], ['Controller button', 'D-pad left'], ['Level (%)'], [PAD_AXIS, 0, PAD_BTN, 13, 16384, 0], 'Left stick X past 50% to D-pad left'],
    [['Controller button', 'Cross'], ['Stick or trigger', 'Right trigger'], ['Value (%)'], [PAD_BTN, 0, PAD_AXIS, 5, 0, 65535], 'Cross to Right trigger at 100%'],
    [['Stick or trigger', 'Right trigger'], ['Controller output', 'Heavy motor'], ['Factor'], [PAD_AXIS, 5, PAD_OUT, 0, 0, TF_UNIT], 'Right trigger to Heavy motor'],
    [['Stick or trigger', 'Right trigger'], ['Controller output', 'Right trigger effect'], ['Factor'], [PAD_AXIS, 5, PAD_OUT, 7, 0, 8], 'Right trigger to Right trigger effect ×0.00012'],
    [['Finger', 'First finger X'], ['Controller button', 'Cross'], ['Level (%)'], [PAD_TOUCH, 2, PAD_BTN, 0, 16383, 0], 'First finger X over 75% to Cross'],
  ] as const)('remap %j to %j asks for %j', async (from, to, asks, [sclass, sid, dclass, did, level, amount], chip) => {
    const { container } = render(() => <DeviceTransform />);
    await pair(container, 'Remap', [...from], [...to]);
    expect(fields(container)).toEqual(asks);
    await click(container, 'Apply');
    expect(box().transforms().entries).toEqual([{ op: TransformOp.Remap, sclass, sid, dclass, did, level, amount }]);
    expect(chips(container)).toEqual([chip]);
  });
});

describe('pad clips', () => {
  it('builds a pad value, an output and a pad edge, and names them on the entry', async () => {
    const { container } = render(() => <DeviceClip />);
    const build = panel(container, 'clip-build');
    await click(build, 'Add');
    await pick(build, 'Control', 'Right trigger');
    await click(build, 'Add');
    await pick(build, 'Control', 'Heavy motor');
    await click(build, 'Add');
    await pick(build, 'Tick', 'Button');
    await click(build, 'Add');
    expect(chips(build)).toEqual(['Left stick 50%, 0%', 'Right trigger 50%', 'Heavy motor 50%', 'Press Cross']);
    await click(build, 'Send');
    expect(mock.appended).toEqual<ClipEntry[]>([
      { kind: 'tick', moves: [{ motion: MOTION_LEFT_STICK, values: [16384, 0] }] },
      { kind: 'tick', moves: [{ motion: MOTION_RIGHT_TRIGGER, values: [32768] }] },
      { kind: 'tick', outputs: [{ cls: PAD_OUT, id: PadOut.MotorLow, value: { kind: 'motor', level: 32768 } }] },
      { kind: 'tick', edges: [{ cls: PAD_BTN, id: 0, action: Action.Press }] },
    ]);
  });

  it('binds a trigger pull past a level, and takes that binding off', async () => {
    const { container } = render(() => <DeviceClip />);
    const triggers = panel(container, 'clip-triggers');
    await pick(triggers, 'Class', 'Stick or trigger');
    await pick(triggers, 'Control', 'Right trigger');
    await click(triggers, 'Bind');
    expect(box().clipTriggers()).toEqual([
      { cls: PAD_AXIS, id: PadAxis.RightTrigger, edge: Direction.Positive, action: ClipOp.Toggle, consume: false, oncePerRun: false, level: 32768 },
    ]);
    expect(chips(triggers)).toEqual(['Right trigger past 50% -> Toggle']);
    await click(triggers, /^Remove/);
    expect(box().clipTriggers()).toEqual([]);
  });

  it('locks the pad during playback, and offers no mouse or keyboard scope', async () => {
    const { container } = render(() => <DeviceClip />);
    const settings = panel(container, 'clip-settings');
    const scopes = within(settings).getAllByRole('checkbox').map((c) => c.closest('label')?.textContent);
    expect(scopes).toEqual([
      'Replayable (kept after playing)', 'Loop', 'Controller buttons', 'Sticks and triggers', 'Motion sensors', 'Fingers', 'Controller outputs',
    ]);
    fireEvent.click(within(settings).getByRole('checkbox', { name: 'Controller outputs' }));
    await settle();
    expect(box().clip().autolock).toBe(0x200);
  });

  it('names a scope by what the pad has of it', () => {
    clone(NUMBERED);
    const { container } = render(() => <DeviceClip />);
    const scopes = within(panel(container, 'clip-settings')).getAllByRole('checkbox').map((c) => c.closest('label')?.textContent);
    expect(scopes.slice(2)).toEqual(['Controller buttons', 'Sticks']);
  });
});

describe('pad catch', () => {
  it('shows the newest value of each control, and what the game sends the pad', async () => {
    const { container } = render(() => <DeviceCatch />);
    await pick(container, 'Preset', 'Controller output');
    await click(container, 'Watch');
    const at = { tsUs: 1000, clk: ClockDomain.Device };
    const colour = { cls: PAD_OUT, id: PadOut.LightColour, value: { kind: 'colour', r: 0, g: 128, b: 255 } };
    const motor = { cls: PAD_OUT, id: PadOut.MotorLow, value: { kind: 'motor', level: 32768, ms: 65535 } };
    mock.events([colour, motor].map((e, i) => ({ id: i, seq: i, ev: { kind: 'pad', pad: { ...at, ...e } } })));
    await settle();
    const row = (name: string) =>
      [...panel(container, 'catch-output').querySelectorAll('tr')].find((r) => r.firstElementChild!.textContent === name)!.lastElementChild!;
    expect(row('Heavy motor').textContent).toBe('50% until changed');
    expect(row('Light colour').querySelector<HTMLElement>('.swatch')!.style.getPropertyValue('--c')).toBe('#0080ff');
  });

  it('shows which keyboard lights are on, from the state sent at the start', async () => {
    clone(NO_PAD, 0, 0b0110n);
    const { container } = render(() => <DeviceCatch />);
    await pick(container, 'Preset', 'Keyboard lights');
    await click(container, 'Watch');
    const lit = { tsUs: 1000, clk: ClockDomain.Device, cls: KEY_LIGHT, dir: Direction.Both, usages: [{ cls: KEY_LIGHT, id: 2 }] };
    mock.events([{ id: 0, seq: 0, ev: { kind: 'usages', snapshot: lit } }]);
    await settle();
    const rows = [...panel(container, 'catch-lights').querySelectorAll('tr')].map((r) => [...r.children].map((c) => c.textContent));
    expect(rows).toEqual([['Num Lock light', 'Off'], ['Caps Lock light', 'On']]);
    expect(container.textContent).toContain('keyboard-lights [Caps Lock light] at start');
  });

  it('watches one side of a class, and shows only the values that side follows', async () => {
    const { container } = render(() => <DeviceCatch />);
    fireEvent.click(within(container).getByRole('radio', { name: 'Custom' }));
    await pick(container, 'Class', `controller-values (${PAD_AXIS})`);
    fireEvent.click(within(container).getByRole('radio', { name: 'Positive' }));
    await click(container, 'Add');
    expect(chips(container)).toEqual(['controller-values any positive']);
    await click(container, 'Watch');
    expect(box().catchState({ offsetUs: 0, ratePpb: 0, delayUs: 0, ageMs: 0 }).entries).toEqual([
      { cls: PAD_AXIS, id: CATCH_ID_ANY, dir: Direction.Positive, capture: 0, dropped: 0 },
    ]);
    expect([...panel(container, 'catch-pad').querySelectorAll('tr')].map((r) => r.firstElementChild!.textContent)).toEqual(['Left trigger', 'Right trigger']);
  });

  it('shows no value for a pad that has left', async () => {
    const { container } = render(() => <DeviceCatch />);
    await pick(container, 'Preset', 'Controller output');
    await click(container, 'Watch');
    const mute = { tsUs: 1000, clk: ClockDomain.Device, cls: PAD_OUT, id: PadOut.LightMute, value: { kind: 'light', level: 1 } };
    mock.events([{ id: 0, seq: 0, ev: { kind: 'pad', pad: mute } }]);
    await settle();
    const text = () =>
      [...panel(container, 'catch-output').querySelectorAll('tr')].find((r) => r.firstElementChild!.textContent === 'Mute light')!.lastElementChild!.textContent;
    expect(text()).toBe('On');
    box().disconnectPad();
    mock.poll();
    await settle();
    expect(text()).toBe('Not set yet');
  });
});

describe('a pad with few controls, on every tab', () => {
  const page = (of: Component) =>
    render(() => (
      <MemoryRouter>
        <Route path="*" component={of} />
      </MemoryRouter>
    )).container;
  const tab = (c: HTMLElement, key: string) => {
    fireEvent.click(c.querySelector(`[data-tab="${key}"]`)!);
    return c.querySelector<HTMLElement>(`[data-pane="${key}"]:not([hidden])`)!;
  };
  const panels = (el: HTMLElement) => [...el.querySelectorAll('.pn[id]')].map((p) => p.id);
  const arrows = (el: HTMLElement) => [...el.querySelectorAll('.dpad button')].map((b) => b.getAttribute('aria-label'));
  const scopes = (el: HTMLElement) =>
    within(panel(el, 'clip-settings')).getAllByRole('checkbox').map((c) => c.closest('label')?.textContent).slice(2);

  const start = (first: PadCaps, pad: PadCaps, of: Component) => {
    clone(first);
    const c = page(of);
    clone(pad);
    mock.poll();
    return c;
  };

  // Each pad alone, then in the place of one with every control.
  it.each([['plugged in first', PEDALS], ['after another pad', DUALSENSE]])('pedals, %s', async (_, first) => {
    const c = start(first, PEDALS, Control);
    const inject = tab(c, 'injection');
    expect(panels(inject)).toEqual(['pad-sticks', 'inject-held']);
    expect(arrows(inject)).toEqual([
      'Push left stick up', 'Push left stick left', 'Push left stick right', 'Push left stick down',
      'Push right stick left', 'Push right stick right',
    ]);
    fireEvent.pointerDown(within(inject).getByRole('button', { name: 'Push right stick right' }));
    expect(chips(panel(c, 'inject-held'))).toEqual(['Right stick X 100%']);
    expect(names(await list(tab(c, 'locks'), 'Control'))).toEqual(['Every stick', 'Left stick X', 'Left stick Y', 'Right stick X']);
    expect(names(await list(tab(c, 'transforms'), 'From control'))).toEqual(['Left stick X', 'Left stick Y', 'Right stick X']);
    expect(names(await list(tab(c, 'catch'), 'Preset'))).toEqual(['Controller input', 'Raw endpoints', 'Bus events']);
    const build = panel(tab(c, 'clips'), 'clip-build');
    expect(names(await list(build, 'Tick'))).toEqual(['Controller value', 'Wait', 'Raw report', 'Control transfer']);
    expect(names(await list(build, 'Control'))).toEqual(['Left stick', 'Right stick X']);
    expect(scopes(c)).toEqual(['Sticks']);
    expect(panels(tab(c, 'light'))).toEqual(['status-light']);
    expect(panels(tab(c, 'advanced'))).toEqual(['rewrite-rules', 'descriptor-patches', 'raw-report', 'control-transfer']);
  });

  it.each([['plugged in first', HANDBRAKE], ['after another pad', DUALSENSE]])('a handbrake, %s', async (_, first) => {
    const c = start(first, HANDBRAKE, Control);
    const inject = tab(c, 'injection');
    expect(panels(inject)).toEqual(['pad-sticks', 'pad-buttons', 'inject-held', 'any-input']);
    expect(arrows(inject)).toEqual(['Push left stick left', 'Push left stick right']);
    expect(within(tab(c, 'locks')).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Stick', 'Controller button']);
    expect(names(await list(tab(c, 'transforms'), 'From control'))).toEqual(['Left stick X']);
    expect(names(await list(tab(c, 'transforms'), 'With control'))).toEqual(['Button 1']);
    expect(names(await list(tab(c, 'catch'), 'Preset'))).toEqual(['Controller input', 'Raw endpoints', 'Bus events']);
    const build = panel(tab(c, 'clips'), 'clip-build');
    expect(names(await list(build, 'Tick'))).toEqual(['Controller value', 'Wait', 'Button', 'Raw report', 'Control transfer']);
    expect(names(await list(build, 'Control'))).toEqual(['Left stick X']);
    await click(build, 'Add');
    expect(chips(build)).toEqual(['Left stick X 50%']);
    expect(scopes(c)).toEqual(['Controller buttons', 'Sticks']);
    expect(panels(tab(c, 'light'))).toEqual(['status-light']);
    expect(panels(tab(c, 'advanced'))).toEqual(['rewrite-rules', 'descriptor-patches', 'raw-report', 'control-transfer']);
  });

  it.each([['pedals', PEDALS, 'Left stick, Right stick'], ['a handbrake', HANDBRAKE, 'Left stick']])('%s on the Device page', (_, pad, fields) => {
    const c = start(pad, pad, Device);
    expect(panels(tab(c, 'overview'))).toEqual(['your-box', 'status', 'performance', 'capabilities']);
    const row = [...panel(c, 'capabilities').querySelectorAll('tr')].find((r) => r.firstElementChild!.textContent === 'Fields');
    expect(row?.lastElementChild!.textContent).toBe(fields);
    expect(panels(tab(c, 'options'))).toContain('imperfect-clone');
    expect(panels(tab(c, 'log'))).toEqual(['device-log']);
  });
});
