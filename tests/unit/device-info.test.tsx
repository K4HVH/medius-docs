import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup } from '@solidjs/testing-library';

// Mutable mock state so each test can pose a different cloned device.
const mock = vi.hoisted(() => ({
  health: null as unknown,
  caps: null as unknown,
  mouse: null as unknown,
  rate: null as unknown,
  stats: null as unknown,
  imperfect: null as unknown,
}));

vi.mock('../../src/app/pages/dashboard/context', () => {
  // The card reads its values through the shared poller now, so the stand-in supplies `poll`
  // rather than a link whose query methods it would call itself.
  const VALUES: Record<string, () => unknown> = {
    deviceInfo: () => mock.mouse,
    caps: () => mock.caps,
    rate: () => mock.rate,
    stats: () => mock.stats,
    imperfect: () => mock.imperfect,
    health: () => mock.health,
  };
  return {
    useDashboard: () => ({
      status: () => 'connected',
      updateOnly: () => false,
      health: () => mock.health,
      link: () => ({}),
      poll: (key: string) => () => VALUES[key]?.() ?? null,
      refreshPoll: () => {},
    }),
  };
});

import DeviceInfo from '../../src/app/pages/dashboard/DeviceInfo';
import { NO_PAD, PadKind } from '../../src/dashboard/protocol';

const health = (over: Partial<Record<string, boolean>> = {}) => ({
  linkUp: true, mouseAttached: false, cloneConfigured: true, injectionActive: false,
  rateConfident: false, lockOn: false, catchOn: false, kbdAttached: false, padAttached: false, ...over,
});
const rate = { nativePeriodUs: 0, pollPeriodUs: 1000, confident: false, changeDriven: true };
const stats = {
  injectEmits: 0, txDrops: 0, txMerges: 0, txMaxdepth: 0, txWedges: 0, wakeups: 0, resetCount: 0,
  configCount: 0, linkRxDrops: 0, hostRxDrops: 0, relayDrops: 0, session: 0, audioInDrops: 0, audioOutDrops: 0,
};

afterEach(cleanup);

describe('DeviceInfo: one Capabilities card', () => {
  it('over-capacity keyboard: keyboard caps + a "Full clone: No" row, no prose card', async () => {
    mock.health = health({ kbdAttached: true });
    // kind 1 = keyboard.
    mock.mouse = { vid: 0x31e3, pid: 0x1232, bcdDevice: 0, bcdUsb: 0x0200, hasSerial: true, hasBos: false, kind: 1, product: 'Huntsman Mini' };
    mock.caps = {
      mouse: { nButtons: 0, hasX: false, hasY: false, hasWheel: false, hasReportId: false, nHid: 5 },
      keyboard: { nKeys: 0xff, nkro: true, hasConsumer: true, hasSystem: false, hasReportId: true },
      mouseChangeDriven: false, kbdChangeDriven: true, pad: NO_PAD, keyLights: 0b1110n,
    };
    mock.rate = rate; mock.stats = stats;
    mock.imperfect = { allowed: false, overCapacity: true, cloneImperfect: false };

    const { findByText, queryByText, container } = render(() => <DeviceInfo />);
    await findByText('Capabilities');                 // one unified card
    await findByText('Rollover');                      // keyboard section (rollover row is keyboard-only)
    await findByText('Media keys');                    // a capability chip
    await findByText('Caps Lock');                     // one of its lights
    await findByText('Huntsman Mini');                  // the cloned device's product name
    // the cloned device's kind, capitalised, shown as a chip (distinct from the section header):
    expect([...container.querySelectorAll('.chip__label')].map((e) => e.textContent)).toContain('Keyboard');
    await findByText(/31E3:1232/);                     // the cloned device's USB id
    await findByText('Full clone');                    // over-capacity as a terse row...
    await findByText(/over box capacity/i); // ...not a prose card
    // the junk I'm killing must be gone:
    expect(queryByText('Not a full copy')).toBeNull();
    expect(queryByText('Your mouse')).toBeNull();
    expect(queryByText('Your keyboard')).toBeNull();
    expect(queryByText(/more separate inputs/)).toBeNull();
  });

  it('plain mouse: Mouse row + "Full clone: Yes", no keyboard row', async () => {
    mock.health = health({ mouseAttached: true });
    // kind 2 = mouse.
    mock.mouse = { vid: 0x046d, pid: 0xc08b, bcdDevice: 0, bcdUsb: 0x0200, hasSerial: false, hasBos: false, kind: 2, product: 'G502 HERO' };
    mock.caps = {
      mouse: { nButtons: 5, hasX: true, hasY: true, hasWheel: true, hasReportId: false, nHid: 1 },
      keyboard: { nKeys: 0, nkro: false, hasConsumer: false, hasSystem: false, hasReportId: false },
      mouseChangeDriven: false, kbdChangeDriven: false, pad: NO_PAD, keyLights: 0b1110n,
    };
    mock.rate = { ...rate, nativePeriodUs: 1000, changeDriven: false, confident: true };
    mock.stats = stats;
    mock.imperfect = { allowed: false, overCapacity: false, cloneImperfect: false };

    const { findByText, queryByText, container } = render(() => <DeviceInfo />);
    await findByText('Capabilities');
    await findByText('Buttons');          // mouse section (buttons row is mouse-only)
    await findByText('Wheel');            // a capability chip
    await findByText('G502 HERO');        // the cloned device's product name
    // the cloned device's kind, capitalised, shown as a chip:
    expect([...container.querySelectorAll('.chip__label')].map((e) => e.textContent)).toContain('Mouse');
    await findByText(/046D:C08B/);
    await findByText('Full clone');
    await findByText('Yes');              // full-clone success chip
    expect(queryByText('Keyboard')).toBeNull();   // no keyboard section, and the kind isn't keyboard
  });
});

describe('DeviceInfo: a clone with nothing to inject into', () => {
  const none = {
    mouse: { nButtons: 0, hasX: false, hasY: false, hasWheel: false, hasReportId: false, nHid: 0 },
    keyboard: { nKeys: 0, nkro: false, hasConsumer: false, hasSystem: false, hasReportId: false },
    mouseChangeDriven: false, kbdChangeDriven: false, pad: NO_PAD, keyLights: 0b1110n,
  };

  it('a device with no HID interface reads as cloned, with no input features', async () => {
    mock.health = health();
    // kind 0 = unknown: a vendor-class pad has no HID interface at all.
    mock.mouse = { vid: 0x045e, pid: 0x028e, bcdDevice: 0x0114, bcdUsb: 0x0200, hasSerial: true, hasBos: false, kind: 0, product: 'Controller' };
    mock.caps = none;
    mock.rate = rate; mock.stats = stats;
    mock.imperfect = { allowed: false, overCapacity: false, cloneImperfect: false };

    const { findByText, queryByText } = render(() => <DeviceInfo />);
    await findByText('Controller');
    await findByText(/045E:028E/);
    await findByText(/no input features/);
    expect(queryByText('No device cloned yet.')).toBeNull();
    expect(queryByText('Buttons')).toBeNull();
    expect(queryByText('Rollover')).toBeNull();
  });

  it('nothing cloned reads as nothing cloned', async () => {
    mock.health = health({ cloneConfigured: false });
    mock.mouse = { vid: 0, pid: 0, bcdDevice: 0, bcdUsb: 0, hasSerial: false, hasBos: false, kind: 0, product: '' };
    mock.caps = none;
    mock.rate = rate; mock.stats = stats;
    mock.imperfect = { allowed: false, overCapacity: false, cloneImperfect: false };

    const { findByText, queryByText } = render(() => <DeviceInfo />);
    await findByText('No device cloned yet.');
    expect(queryByText(/no input features/)).toBeNull();
    expect(queryByText('Full clone')).toBeNull();
    expect(queryByText('Serial number')).toBeNull();
  });

  it('an attached device refused for capacity says so, not "yet"', async () => {
    mock.health = health({ mouseAttached: true, cloneConfigured: false });
    mock.mouse = { vid: 0, pid: 0, bcdDevice: 0, bcdUsb: 0, hasSerial: false, hasBos: false, kind: 0, product: '' };
    mock.caps = none;
    mock.rate = rate; mock.stats = stats;
    mock.imperfect = { allowed: false, overCapacity: true, cloneImperfect: false };

    const { findByText, queryByText } = render(() => <DeviceInfo />);
    await findByText(/attached but not cloned/);
    await findByText(/over box capacity/i);
    expect(queryByText('No device cloned yet.')).toBeNull();
    expect(queryByText('Serial number')).toBeNull();
  });

  it('a pad refused for its audio reads as refused, with the reason', async () => {
    mock.health = health({ cloneConfigured: false });
    mock.mouse = { vid: 0, pid: 0, bcdDevice: 0, bcdUsb: 0, hasSerial: false, hasBos: false, kind: 0, product: '' };
    mock.caps = none;
    mock.rate = rate; mock.stats = stats;
    mock.imperfect = { allowed: false, overCapacity: false, cloneImperfect: true };

    const { container } = render(() => <DeviceInfo />);
    const rows = [...container.querySelectorAll('#capabilities tr')].map((r) => [...r.children].map((c) => c.textContent));
    expect(rows).toEqual([['Full clone', 'No'], ['Reason', 'Only clones imperfectly']]);
    expect(container.querySelector('#capabilities p')!.textContent).toBe('A device is attached but not cloned; the box log says why.');
  });
});

describe('DeviceInfo: an imperfect clone of a normal device', () => {
  it('a patch set or forced rate reads "Full clone: No" without an over-capacity device', async () => {
    mock.health = health({ mouseAttached: true });
    mock.mouse = { vid: 0x046d, pid: 0xc08b, bcdDevice: 0, bcdUsb: 0x0200, hasSerial: false, hasBos: false, kind: 2, product: 'G502 HERO' };
    mock.caps = {
      mouse: { nButtons: 5, hasX: true, hasY: true, hasWheel: true, hasReportId: false, nHid: 1 },
      keyboard: { nKeys: 0, nkro: false, hasConsumer: false, hasSystem: false, hasReportId: false },
      mouseChangeDriven: false, kbdChangeDriven: false, pad: NO_PAD, keyLights: 0b1110n,
    };
    mock.rate = { ...rate, nativePeriodUs: 1000, changeDriven: false, confident: true };
    mock.stats = stats;
    mock.imperfect = { allowed: true, overCapacity: false, cloneImperfect: true };

    const { findByText, queryByText } = render(() => <DeviceInfo />);
    await findByText('Full clone');
    await findByText('Imperfect clone');
    expect(queryByText('Yes')).toBeNull();
  });
});

describe('DeviceInfo: the Performance card', () => {
  const mouse = () => {
    mock.health = health({ mouseAttached: true });
    mock.mouse = { vid: 0x046d, pid: 0xc08b, bcdDevice: 0, bcdUsb: 0x0200, hasSerial: false, hasBos: false, kind: 2, product: 'G502 HERO' };
    mock.caps = {
      mouse: { nButtons: 5, hasX: true, hasY: true, hasWheel: true, hasReportId: false, nHid: 1 },
      keyboard: { nKeys: 0, nkro: false, hasConsumer: false, hasSystem: false, hasReportId: false },
      mouseChangeDriven: false, kbdChangeDriven: false, pad: NO_PAD, keyLights: 0b1110n,
    };
    mock.rate = { ...rate, nativePeriodUs: 1000, changeDriven: false, confident: true };
    mock.imperfect = { allowed: false, overCapacity: false, cloneImperfect: false };
  };

  const chip = (container: HTMLElement, row: string) =>
    [...container.querySelectorAll('tr')].find((tr) => tr.firstElementChild?.textContent === row)?.querySelector('.chip');

  it('a box losing nothing shows every counter at zero', async () => {
    mouse();
    mock.stats = stats;
    const { findByText, container } = render(() => <DeviceInfo />);
    await findByText('PC delivery');
    expect(chip(container, 'PC delivery')?.textContent).toBe('0 dropped, 0 recovered');
    expect(chip(container, 'Device link')?.textContent).toBe('0 dropped');
    expect(chip(container, 'Host link')?.textContent).toBe('0 dropped');
    expect(chip(container, 'Relay')?.textContent).toBe('0 dropped');
    expect(container.querySelector('.chip--warning')).toBeNull();
    expect(container.querySelector('.chip--info')).toBeNull();
  });

  it('each counter shows its count on a separate row', async () => {
    mouse();
    mock.stats = { ...stats, txDrops: 3, txWedges: 1, linkRxDrops: 4, hostRxDrops: 11, relayDrops: 202 };
    const { findByText, container } = render(() => <DeviceInfo />);
    await findByText('PC delivery');
    expect(chip(container, 'PC delivery')?.textContent).toBe('3 dropped, 1 recovered');
    expect(chip(container, 'Device link')?.textContent).toBe('4 dropped');
    expect(chip(container, 'Host link')?.textContent).toBe('11 dropped');
    expect(chip(container, 'Relay')?.textContent).toBe('202 dropped');
  });

  it('a relayed-stream count is an info chip, a lost-input count a warning', async () => {
    mouse();
    mock.stats = { ...stats, relayDrops: 202 };
    const { findByText, container } = render(() => <DeviceInfo />);
    await findByText('Relay');
    expect(chip(container, 'Relay')?.classList.contains('chip--info')).toBe(true);
    expect(container.querySelector('.chip--warning')).toBeNull();
  });
});
