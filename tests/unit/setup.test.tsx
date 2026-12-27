import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import type { ConnectVerdict } from '../../src/dashboard/serial';

// Real signals, not plain-object accessors: a stub that cannot notify leaves mutations that break
// whole screens green.
const st = vi.hoisted(() => ({
  make: () => {
    const [running, setRunning] = createSignal(false);
    const [error, setError] = createSignal<string | null>(null);
    const [found, setFound] = createSignal<string>('disconnected');
    const [progress, setProgress] = createSignal<{ phase: string; written?: number; total?: number } | null>(null);
    return { running, setRunning, error, setError, found, setFound, progress, setProgress };
  },
}));

const mock = vi.hoisted(() => ({
  s: null as ReturnType<(typeof st)['make']> | null,
  supported: true,
  secure: true,
  flashOk: true,
  flashError: 'That port is still held by an earlier session.',
  chooserEmpty: false,
  releasesThrow: false,
  releasesNone: false,
  flashed: [] as string[],
  metas: [] as unknown[],
  romCalls: 0,
  romAll: [] as boolean[],
  // The port Show all ports on the first step hands back, and the ports Connect's registry was given.
  anyPort: null as SerialPort | null,
  anyCalls: 0,
  addedPorts: [] as unknown[],
  answering: ['aaaaaaaaaaaa'] as string[],
  befores: [] as string[][],
  disconnects: 0,
  findVerdict: null as ConnectVerdict | null,
  // What Connect's pick in the chooser finds; held while `holdAdd` is set.
  added: { ok: false, verdict: { kind: 'no-port' } } as unknown,
  holdAdd: null as Promise<void> | null,
  adds: 0,
  assets: [
    { name: 'medius_device-factory.bin', size: 1, url: 'd' },
    { name: 'medius_host-factory.bin', size: 1, url: 'h' },
  ] as { name: string; size: number; url: string }[],
}));

vi.mock('../../src/app/pages/dashboard/context', () => ({
  useBoxes: () => ({
    supported: mock.supported,
    secure: mock.secure,
    snapshot: () => ({ answering: new Set(mock.answering), all: new Set(mock.answering) }),
    connectNew: async (before: { answering: ReadonlySet<string> }) => {
      mock.befores.push([...before.answering]);
      if (mock.findVerdict) return mock.findVerdict;
      mock.s!.setFound('connected');
      return null;
    },
    add: async () => {
      mock.adds += 1;
      if (mock.holdAdd) await mock.holdAdd;
      return mock.added;
    },
    addPort: async (port: SerialPort) => {
      mock.addedPorts.push(port);
      return mock.added;
    },
    selected: () => ({
      key: 'bbbbbbbbbbbb',
      session: {
        status: () => mock.s!.found(),
        disconnect: async () => {
          mock.disconnects += 1;
        },
      },
    }),
  }),
  useNativeFlash: () => ({
    progress: () => mock.s!.progress(),
    error: () => mock.s!.error(),
    running: () => mock.s!.running(),
    clear: () => {},
    flash: async (_port: unknown, image: Uint8Array, _kind: string, meta: unknown) => {
      mock.flashed.push(new TextDecoder().decode(image));
      mock.metas.push(meta);
      mock.s!.setError(null);
      if (!mock.flashOk) mock.s!.setError(mock.flashError);
      return mock.flashOk;
    },
  }),
}));

vi.mock('../../src/dashboard/firmware', () => ({
  fetchReleases: async () => {
    if (mock.releasesThrow) throw new Error('firmware fetch is not set up on this server');
    if (mock.releasesNone) return [];
    return [{ tag: 'v3.2.0', assets: mock.assets }];
  },
  // The stand-in returns the asset's name, so the image identifies where it came from.
  downloadAsset: async (a: { name: string }) => new TextEncoder().encode(a.name),
}));

vi.mock('../../src/dashboard/serial', () => ({
  ESP_ROM_VID: 0x303a,
  requestAnyPort: async () => {
    mock.anyCalls += 1;
    if (!mock.anyPort) throw new DOMException('No port selected', 'NotFoundError');
    return mock.anyPort;
  },
  requestRomPort: async (all = false) => {
    mock.romCalls += 1;
    mock.romAll.push(all);
    if (mock.chooserEmpty) throw new DOMException('No port selected', 'NotFoundError');
    return {} as SerialPort;
  },
}));

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@solidjs/router', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: '/dashboard/setup', hash: '' }),
  A: (p: { children: unknown }) => p.children,
}));

import Setup from '../../src/app/pages/dashboard/Setup';

const mount = () => {
  mock.s = st.make();
  mock.s.setFound('disconnected');
  return render(() => <Setup />);
};

afterEach(() => {
  cleanup();
  mock.supported = true;
  mock.secure = true;
  mock.flashOk = true;
  mock.chooserEmpty = false;
  mock.releasesThrow = false;
  mock.releasesNone = false;
  mock.answering = ['aaaaaaaaaaaa'];
  mock.befores = [];
  mock.disconnects = 0;
  mock.findVerdict = null;
  mock.added = { ok: false, verdict: { kind: 'no-port' } };
  mock.holdAdd = null;
  mock.adds = 0;
  mock.flashed = [];
  mock.metas = [];
  mock.romCalls = 0;
  mock.romAll = [];
  mock.anyPort = null;
  mock.anyCalls = 0;
  mock.addedPorts = [];
  mock.assets = [
    { name: 'medius_device-factory.bin', size: 1, url: 'd' },
    { name: 'medius_host-factory.bin', size: 1, url: 'h' },
  ];
  navigate.mockClear();
});

const install = (r: ReturnType<typeof render>) =>
  r.getByRole('button', { name: /^install$/i }).click();

// Install the main chip, clear USB1, install the mouse-side chip, clear USB3.
const walk = async () => {
  const r = mount();
  await waitFor(() => r.getByRole('button', { name: /^install$/i }));
  install(r);
  await waitFor(() => r.getByRole('button', { name: /^done$/i }));
  r.getByRole('button', { name: /^done$/i }).click();
  await waitFor(() => r.getByRole('button', { name: /^install$/i }));
  install(r);
  await waitFor(() => r.getByRole('button', { name: /^done$/i }));
  r.getByRole('button', { name: /^done$/i }).click();
  return r;
};

describe('Setup', () => {
  // A port the chooser hands back, as the registry finds it.
  const found = (status: string, verdict: ConnectVerdict | null) => ({
    ok: true,
    entry: { key: 'port:1', session: { status: () => status, verdict: () => verdict } },
  });

  it('Connect beside Install picks a box that runs Medius, and says nothing more when it connects', async () => {
    mock.added = found('connected', null);
    const r = mount();
    fireEvent.click(r.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(mock.adds).toBe(1));
    await new Promise((res) => setTimeout(res, 0));
    expect(r.queryByRole('alert')).toBeNull();
    expect(mock.flashed).toEqual([]);
  });

  it("a port that isn't a Medius box says so where Connect was, which then reads Retry", async () => {
    mock.added = found('disconnected', { kind: 'silent' });
    const r = mount();
    fireEvent.click(r.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(r.getByRole('alert').textContent).toBe("That port isn't a Medius box. Pick another, or install Medius."));
    expect(r.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('Install opens the filtered chooser', async () => {
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    await waitFor(() => expect(mock.romAll).toEqual([false]));
  });

  // A port the unfiltered chooser hands back, with the USB IDs Web Serial reports for it.
  const port = (usbVendorId: number, usbProductId: number) => ({ getInfo: () => ({ usbVendorId, usbProductId }) }) as SerialPort;
  const allPorts = async (r: ReturnType<typeof render>) => {
    await waitFor(() => expect((r.getByRole('button', { name: 'Show all ports' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(r.getByRole('button', { name: 'Show all ports' }));
  };

  it('Show all ports on the first step installs the main chip from a port in download mode', async () => {
    const rom = port(0x303a, 0x0009);
    mock.anyPort = rom;
    const r = mount();
    await allPorts(r);
    await waitFor(() => expect(mock.flashed).toEqual(['medius_device-factory.bin']));
    expect(mock.anyCalls).toBe(1);
    expect(mock.romCalls).toBe(0);
    expect(mock.addedPorts).toEqual([]);
  });

  it('Show all ports on the first step connects any other port picked as a box, and names its IDs if it is not one', async () => {
    const ch343 = port(0x1a86, 0x55d3);
    mock.anyPort = ch343;
    mock.added = found('disconnected', { kind: 'silent', ids: '1a86:55d3' });
    const r = mount();
    await allPorts(r);
    await waitFor(() =>
      expect(r.getByRole('alert').textContent).toBe("That port (1a86:55d3) isn't a Medius box. Pick another, or install Medius."),
    );
    expect(mock.addedPorts).toEqual([ch343]);
    expect(mock.adds).toBe(0);
    expect(mock.flashed).toEqual([]);
  });

  it('a Show all ports closed without a pick says so and what to press', async () => {
    const r = mount();
    await allPorts(r);
    await waitFor(() =>
      expect(r.getAllByRole('alert').map((a) => a.textContent)).toEqual([
        'No port was picked. Press Show all ports, then pick the box in the list.',
      ]),
    );
    expect(mock.addedPorts).toEqual([]);
    expect(mock.flashed).toEqual([]);
  });

  it('Show all ports on the mouse-side step opens the unfiltered chooser for the installer alone', async () => {
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    await waitFor(() => r.getByRole('button', { name: /^done$/i }));
    r.getByRole('button', { name: /^done$/i }).click();
    await allPorts(r);
    await waitFor(() => expect(mock.flashed).toEqual(['medius_device-factory.bin', 'medius_host-factory.bin']));
    expect(mock.romAll).toEqual([false, true]);
    expect(mock.anyCalls).toBe(0);
  });

  it('an Install after a failed Connect shows only why the Install failed', async () => {
    mock.added = found('disconnected', { kind: 'silent' });
    mock.chooserEmpty = true;
    const r = mount();
    fireEvent.click(r.getByRole('button', { name: 'Connect' }));
    await waitFor(() => r.getByRole('button', { name: 'Retry' }));
    install(r);
    await waitFor(() => expect(mock.romCalls).toBe(1));
    await waitFor(() => expect(r.getAllByRole('alert').map((a) => a.textContent)).toEqual(['Nothing to install to. If the box is plugged in as shown, press Show all ports.']));
  });

  it('a Connect after a failed Install shows only why the Connect failed', async () => {
    mock.added = found('disconnected', { kind: 'silent' });
    mock.chooserEmpty = true;
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    await r.findByRole('alert');
    fireEvent.click(r.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(mock.adds).toBe(1));
    await waitFor(() =>
      expect(r.getAllByRole('alert').map((a) => a.textContent)).toEqual([
        "That port isn't a Medius box. Pick another, or install Medius.",
      ]),
    );
  });

  it('a port another program holds, or no port, says why', async () => {
    mock.added = { ok: false, verdict: { kind: 'busy' } };
    const r = mount();
    fireEvent.click(r.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(r.getByRole('alert').textContent).toBe("The port won't open. Close any program using it. If that doesn't help, unplug USB2 and plug it back in."));
    mock.added = { ok: false, verdict: { kind: 'no-port' } };
    fireEvent.click(r.getByRole('button', { name: 'Retry' }));
    await waitFor(() =>
      expect(r.getByRole('alert').textContent).toBe(
        "This browser can't see your box. Close any program using it, then unplug USB2 and plug it back in.",
      ),
    );
  });

  it('reads Connecting... from the click until the port is checked, with Install locked', async () => {
    let release = () => {};
    mock.holdAdd = new Promise<void>((res) => (release = res));
    mock.added = found('disconnected', { kind: 'silent' });
    const r = mount();
    fireEvent.click(r.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(r.getByRole('button', { name: 'Connecting...' })).toBeTruthy());
    expect((r.getByRole('button', { name: 'Install' }) as HTMLButtonElement).disabled).toBe(true);
    release();
    await waitFor(() => expect(r.getByRole('button', { name: 'Retry' })).toBeTruthy());
    expect((r.getByRole('button', { name: 'Install' }) as HTMLButtonElement).disabled).toBe(false);
  });


  it('names a phase with no count over a running track while installing, never a 0% figure', async () => {
    const r = mount();
    mock.s!.setRunning(true);
    mock.s!.setProgress({ phase: 'connecting' });
    await waitFor(() => expect(r.container.querySelector('#installing .pct')?.textContent).toBe('Connecting'));
    expect(r.container.querySelector('#installing .track.wait')).not.toBeNull();
    mock.s!.setProgress({ phase: 'writing', written: 40, total: 100 });
    await waitFor(() => expect(r.container.querySelector('#installing .pct')?.textContent).toBe('40%'));
    expect(r.container.querySelector('#installing .track.wait')).toBeNull();
  });

  it('says Installing over the one count, never a word for each phase', async () => {
    const r = mount();
    mock.s!.setRunning(true);
    mock.s!.setProgress({ phase: 'writing', written: 1, total: 4 });
    await waitFor(() => expect(r.container.querySelector('#installing .pct')?.textContent).toBe('25%'));
    expect(r.container.querySelector('#installing .cue')?.textContent).toBe('Installing');
    mock.s!.setProgress({ phase: 'erasing' });
    await waitFor(() => expect(r.container.querySelector('#installing .pct')?.textContent).toBe('Erasing'));
    expect(r.container.querySelector('#installing .cue')?.textContent).toBe('Installing');
  });

  it('starts on the first install, with no questions to answer first', async () => {
    const r = mount();
    await waitFor(() => expect(r.container.querySelector('.stages .now')?.textContent).toMatch(/main chip/i));
    expect(r.getByRole('button', { name: /^install$/i })).toBeTruthy();
  });

  it('names the button by its socket on BOTH install screens, and never names a chip', async () => {
    const r = mount();
    await waitFor(() => expect(r.container.textContent).toMatch(/button next to USB1/i));
    expect(r.container.textContent).not.toMatch(/button next to USB3/i);
    install(r);
    await waitFor(() => r.getByRole('button', { name: /^done$/i }));
    r.getByRole('button', { name: /^done$/i }).click();
    await waitFor(() => expect(r.container.textContent).toMatch(/button next to USB3/i));
    expect(r.container.textContent).not.toMatch(/button next to USB1/i);
    // The instruction names the socket; the drawing beside it labels the chips.
    const cues = [...r.container.querySelectorAll('.cue')].map((c) => c.textContent).join(' ');
    expect(cues).not.toMatch(/left button|right button|main chip|mouse-side chip/i);
  });

  it('an empty chooser lands on a retry that says what to fix, not on nothing', async () => {
    mock.chooserEmpty = true;
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    const alert = await r.findByRole('alert');
    expect(alert.textContent).toMatch(/nothing to install to/i);
    expect(alert.textContent).not.toMatch(/button next to/i);
    // The badge is what carries the instruction.
    expect(r.container.textContent).toMatch(/button next to USB1/i);
    expect(mock.flashed).toEqual([]);
  });

  it('keeps the reason a failed flash gave instead of a message that cannot fix it', async () => {
    mock.flashOk = false;
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    const alert = await r.findByRole('alert');
    await waitFor(() => expect(alert.textContent).toContain('held by an earlier session'));
  });

  it('a flash that fails stays on the same step', async () => {
    mock.flashOk = false;
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    await r.findByRole('alert');
    expect(r.queryByRole('button', { name: /^done$/i })).toBeNull();
    expect(r.getByRole('button', { name: /^install$/i })).toBeTruthy();
  });

  it('a release with no image never reaches the chooser', async () => {
    mock.assets = [];
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    await waitFor(() => expect(r.container.textContent).toMatch(/isn't ready/i));
    expect(mock.romCalls).toBe(0);
  });

  it('a release fetch that failed says so where Install was, and Retry fetches again', async () => {
    mock.releasesThrow = true;
    const r = mount();
    await waitFor(() => expect(r.container.textContent).toMatch(/release list didn't load/i));
    expect(r.queryByRole('button', { name: /^install$/i })).toBeNull();
    mock.releasesThrow = false;
    fireEvent.click(r.getByRole('button', { name: /^retry$/i }));
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    expect(r.container.textContent).not.toMatch(/didn't load/i);
  });

  it('an empty release list says none is published, not that the list failed', async () => {
    mock.releasesNone = true;
    const r = mount();
    await waitFor(() => expect(r.container.textContent).toMatch(/no release is published yet/i));
    expect(r.container.textContent).not.toMatch(/didn't load/i);
    expect(r.queryByRole('button', { name: /^install$/i })).toBeNull();
  });

  it('writes the main chip image first and the mouse-side image second, never the other way', async () => {
    await walk();
    await waitFor(() =>
      expect(mock.flashed).toEqual(['medius_device-factory.bin', 'medius_host-factory.bin']),
    );
    expect(mock.metas).toEqual([
      { page: 'setup', chip: 'device', source: 'release' },
      { page: 'setup', chip: 'host', source: 'release' },
    ]);
  });

  it('gates USB3 behind taking USB1 out, and the finish behind taking USB3 out', async () => {
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    const now = () => r.container.querySelector('.stages .now')?.textContent ?? '';
    await waitFor(() => expect(now()).toMatch(/unplug usb1/i));
    expect(r.queryByRole('button', { name: /^install$/i })).toBeNull();
    r.getByRole('button', { name: /^done$/i }).click();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    await waitFor(() => expect(now()).toMatch(/unplug usb3/i));
    expect(r.queryByRole('button', { name: /^connect$/i })).toBeNull();
  });

  it('remembers which boxes answered before the install, and looks for one that answers after', async () => {
    const r = mount();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    await waitFor(() => r.getByRole('button', { name: /^done$/i }));
    // A box that starts answering while the wizard runs is still not one that answered before.
    mock.answering = ['aaaaaaaaaaaa', 'bbbbbbbbbbbb'];
    r.getByRole('button', { name: /^done$/i }).click();
    await waitFor(() => r.getByRole('button', { name: /^install$/i }));
    install(r);
    await waitFor(() => r.getByRole('button', { name: /^done$/i }));
    r.getByRole('button', { name: /^done$/i }).click();
    await waitFor(() => r.getByRole('button', { name: /^connect$/i }));
    r.getByRole('button', { name: /^connect$/i }).click();
    await waitFor(() => expect(mock.befores).toEqual([['aaaaaaaaaaaa']]));
  });

  it('an install leaves every box this page holds alone', async () => {
    await walk();
    expect(mock.flashed).toHaveLength(2);
    expect(mock.disconnects).toBe(0);
  });

  it('a connect that finds no box says why, and offers it again', async () => {
    mock.findVerdict = { kind: 'silent' };
    const r = await walk();
    await waitFor(() => r.getByRole('button', { name: /^connect$/i }));
    r.getByRole('button', { name: /^connect$/i }).click();
    const alert = await r.findByRole('alert');
    expect(alert.textContent).toMatch(/isn't answering/i);
    expect(r.container.textContent).not.toMatch(/installed\./i);
    expect(r.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('ends on connect, and says so once the box answers', async () => {
    const r = await walk();
    await waitFor(() => r.getByRole('button', { name: /^connect$/i }));
    r.getByRole('button', { name: /^connect$/i }).click();
    await waitFor(() => expect(r.container.textContent).toMatch(/installed\./i));
    r.getByRole('button', { name: /finish/i }).click();
    expect(navigate).toHaveBeenCalledWith('/dashboard');
  });

  it('an unsupported browser sees the first step, with the reason where Install was', async () => {
    mock.supported = false;
    const r = mount();
    expect(r.container.querySelector('.stages .now')?.textContent).toMatch(/main chip/i);
    expect(r.container.textContent).toMatch(/Hold the button next to USB1/);
    expect(r.container.textContent).toMatch(/Open this page in Chrome/);
    expect(r.container.textContent).not.toMatch(/Browser not supported/);
    expect(r.queryByRole('button')).toBeNull();
  });

  it('an insecure origin sees the first step, with the reason where Install was', async () => {
    mock.secure = false;
    const r = mount();
    expect(r.container.querySelector('.stages .now')?.textContent).toMatch(/main chip/i);
    expect(r.container.textContent).toMatch(/isn't secure/);
    expect(r.queryByRole('button')).toBeNull();
  });

  it('Retry after a box that is not answering looks again, without the chooser', async () => {
    mock.findVerdict = { kind: 'silent' };
    const r = await walk();
    await waitFor(() => r.getByRole('button', { name: /^connect$/i }));
    r.getByRole('button', { name: /^connect$/i }).click();
    await r.findByRole('alert');
    mock.findVerdict = null;
    r.getByRole('button', { name: 'Retry' }).click();
    await waitFor(() => expect(r.container.textContent).toMatch(/installed\./i));
    expect(mock.befores).toHaveLength(2);
  });
});
