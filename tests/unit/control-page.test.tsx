import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@solidjs/testing-library';
import { MemoryRouter, Route } from '@solidjs/router';
import { BoxesContext, DashboardContext, type Boxes, type DashboardContextValue } from '../../src/app/pages/dashboard/context';
import Control from '../../src/app/pages/dashboard/Control';
import { ClipOp, ClipState, Direction, EmitMode, PROTO_VER, RenderMode } from '../../src/dashboard/protocol';

// The Control page mounts five cards against one context. Each card has separate unit tests; this
// covers what those cannot: that the whole page composes, that every card reaches the connected
// branch, and that a card cannot throw during mount and take the page down with it.

const health = {
  linkUp: true,
  mouseAttached: true,
  cloneConfigured: true,
  injectionActive: false,
  rateConfident: true,
  lockOn: true,
  catchOn: true,
  kbdAttached: true,
};

const VALUES: Record<string, unknown> = {
  health,
  version: { protoVer: PROTO_VER, fwMajor: 3, fwMinor: 4, fwPatch: 2, mac: [1, 2, 3, 4, 5, 6], name: 'Medius-1A2B' },
  locks: {
    entries: [
      { cls: 3, id: 0, direction: 1, scale: 0 },
      { cls: 3, id: 0, direction: 2, scale: 0 },
      { cls: 1, id: 0xffff, direction: 1, scale: 0 },
      // A weighed direction, which the list has to render as a percentage rather than a block.
      { cls: 3, id: 1, direction: 4, scale: 40 },
    ],
  },
  catch: {
    tableFull: false,
    dropped: 4,
    clock: { offsetUs: -12345, ratePpb: 0, delayUs: 83, ageMs: 340 },
    entries: [{ cls: 3, id: 0xffff, dir: 0, capture: 0, dropped: 1 }],
  },
  clip: {
    state: ClipState.Playing,
    freeBytes: 65000,
    totalBytes: 536,
    played: 240,
    ticks: 48,
    underruns: 1,
    overruns: 0,
    seqGaps: 0,
    xfers: 0,
    xferErrs: 0,
    gated: 0,
    held: [{ cls: 0, id: 0 }],
    autolock: 0x05,
    loop: true,
    retain: true,
    finalized: true,
    ride: false,
    triggers: [{ cls: 1, id: 0x3a, edge: Direction.Positive, action: ClipOp.Toggle, consume: true }],
    packetTriggers: [],
  },
  imperfect: { allowed: false, overCapacity: false, cloneImperfect: false },
  moveRide: 0,
  render: { mode: RenderMode.Despiked, full: false, ready: false },
  emit: { mode: EmitMode.Fixed, fixedHz: 250, resolvedHz: 250 },
};

const stub = (over: Partial<Record<string, unknown>> = {}): DashboardContextValue =>
  ({
    supported: true,
    secure: true,
    status: () => 'connected',
      updateOnly: () => false,
    version: () => VALUES.version,
    health: () => health,
    error: () => null,
    verdict: () => null,
    link: () => ({
      lock: async () => {},
      unlock: async () => {},
      inject: async () => {},
      moveRel: async () => {},
      wheel: async () => {},
      reset: async () => {},
      led: async () => {},
      catch: async () => {},
      uncatch: async () => {},
      queryCatch: async () => VALUES.catch,
      clipCtrl: async () => {},
      clipSet: async () => {},
      clipAppend: async () => {},
      clipTrigger: async () => {},
      clipUntrigger: async () => {},
    }),
    connect: async () => {},
    disconnect: async () => {},
    held: () => true,
    present: () => true,
    deviceLog: () => [],
    deviceLogAdded: () => 0,
    clearDeviceLog: () => {},
    inputEvents: () => [],
    inputEventsAdded: () => 0,
    clearInputEvents: () => {},
    poll: (key: string) => () => ({ ...VALUES, ...over })[key] ?? null,
    pollUnreadable: () => () => false,
    refreshPoll: () => {},
    ...over,
  }) as unknown as DashboardContextValue;

const mount = (value = stub()) =>
  render(() => (
    <MemoryRouter
      root={(props) => (
        // The card's Add box picks Add box through the registry.
        <BoxesContext.Provider value={{ select: () => {} } as unknown as Boxes}>
          <DashboardContext.Provider value={value}>{props.children}</DashboardContext.Provider>
        </BoxesContext.Provider>
      )}
    >
      <Route path="*" component={Control} />
    </MemoryRouter>
  ));

afterEach(cleanup);

describe('Control page', () => {
  it('a box newer than the page is called newer, never told it speaks an older protocol', async () => {
    const newer = { ...(VALUES.version as object), protoVer: PROTO_VER + 1 };
    const { findByText, queryByText } = mount(stub({ updateOnly: () => true, version: () => newer as never }));
    expect(await findByText('Newer firmware')).toBeTruthy();
    expect(queryByText('Update needed')).toBeNull();
  });

  // A failed connect used to fall into the same fallback as a clean disconnect, so the page showed
  // the Connect button again and said nothing. It says why now, through the shared panel.
  it('says why a connect failed rather than offering a bare Connect button', async () => {
    const { findByRole, queryByText } = mount(
      stub({ status: () => 'disconnected', verdict: () => ({ kind: 'no-port' }) }),
    );
    const alert = await findByRole('alert');
    expect(alert.textContent).toMatch(/USB2/);
    expect(queryByText('Connect')).toBeNull();
    expect(queryByText('Retry')).toBeTruthy();
  });

  it('still surfaces an update failure that left the page in an error state', async () => {
    const { findByRole } = mount(
      stub({ status: () => 'error', error: () => 'the mouse-side chip did not come back' }),
    );
    const alert = await findByRole('alert');
    expect(alert.textContent).toContain('the mouse-side chip did not come back');
  });

  it('says why the Connect button is disabled on an unsupported browser', async () => {
    const { findByText } = mount(stub({ status: () => 'disconnected', supported: false }));
    await findByText(/This browser can't talk to your box/);
  });

  it('shows a connecting state while the handshake runs', async () => {
    const { findByText, queryByText } = mount(stub({ status: () => 'connecting' }));
    await findByText('Connecting...');
    expect(queryByText('Connect')).toBeNull();
  });

  it('mounts every card when connected', async () => {
    const { findByText, findAllByText } = mount();
    await findByText('Injection');
    await findByText('Input locks');
    await findByText('Transforms');
    // The tab, and the heading of the panel under it.
    expect(await findAllByText('Status light')).toHaveLength(2);
    await findByText('Input catch');
    await findByText('Clip playback');
    await findByText('Clear everything');
    // The Advanced tab: what was the Advanced control page.
    await findByText('Rewrite rules');
    await findByText('Descriptor patches');
    await findByText('Raw report');
    await findByText('Control transfer');
  });

  it('shows only the connect prompt when disconnected', async () => {
    const { findByText, queryByText } = mount(
      stub({ status: () => 'disconnected', health: () => null }),
    );
    await findByText('Your box');
    expect(queryByText('Injection')).toBeNull();
    expect(queryByText('Clip playback')).toBeNull();
  });

  it('a box that stopped answering shows that, not the controls or a Connect button', async () => {
    const { findByText, queryByText, queryByRole } = mount(stub({ status: () => 'lost', health: () => null }));
    await findByText(/isn't answering/i);
    expect(queryByText('Injection')).toBeNull();
    expect(queryByRole('button', { name: /^connect$/i })).toBeNull();
  });

  it('while this box updates, the card offers its progress rather than a dead button', async () => {
    const { findByRole } = mount(stub({ status: () => 'flashing', health: () => null }));
    const go = (await findByRole('button', { name: /go to update/i })) as HTMLButtonElement;
    expect(go.disabled).toBe(false);
  });

  it('says in one short line what the safety clear resets, and the one thing it keeps', async () => {
    // It is the box-wide clear: locks, the catch table and the loaded clip go with it, so a button
    // labelled "release the keys" would be a trap next to a live event stream. RESET keeps the stored
    // descriptor patches, which sit on this page too.
    const { findByText } = mount();
    expect(await findByText('Resets every control here except patches')).toBeTruthy();
  });

  it('says what Clear everything did on the line under it, so the header never grows', async () => {
    const base = stub();
    let refuse = true;
    const link = (base.link as unknown as () => Record<string, unknown>)();
    const value = stub({
      link: () => ({
        ...link,
        reset: async () => {
          if (refuse) throw new Error('The box refused that.');
        },
      }),
    });
    const { findByText, container } = mount(value);
    const aside = () => container.querySelector('.page-header__aside')!;
    fireEvent.click(await findByText('Clear everything'));
    await waitFor(() => expect(aside().querySelector('[role="alert"]')?.textContent).toBe('The box refused that.'));
    expect(aside().querySelectorAll('p')).toHaveLength(1);
    expect(aside().querySelector('.callout')).toBeNull();
    refuse = false;
    fireEvent.click(await findByText('Clear everything'));
    await waitFor(() => expect(aside().querySelector('p')!.textContent).toBe('Sent.'));
    expect(aside().querySelectorAll('p')).toHaveLength(1);
  });

  it('reads every table Clear everything emptied again', async () => {
    const read: string[] = [];
    const { findByText } = mount(stub({ refreshPoll: (key: string) => void read.push(key) }));
    fireEvent.click(await findByText('Clear everything'));
    await findByText('Sent.');
    await waitFor(() =>
      expect([...read].sort()).toEqual(['catch', 'clip', 'clipTriggers', 'locks', 'rewrite', 'stats', 'transforms']),
    );
  });

  it('renders a blanket lock the picker cannot build but another client can set', async () => {
    // The active list has always been able to show these; only the picker was limited.
    const { findByText } = mount();
    await findByText('All keys press blocked');
  });

  it('renders a weighed direction as its percentage, not as a lock', async () => {
    const { findByText } = mount();
    await findByText('Y (up/down) against injection at 40%');
  });

  it('surfaces the cross-chip clock estimate rather than dropping it', async () => {
    const { findByRole, container } = mount();
    // The catch tab only reads the clock while streaming, so open it and start the stream first.
    (await findByRole('tab', { name: 'Input catch' })).click();
    (await findByRole('button', { name: 'Watch' })).click();
    await new Promise((r) => setTimeout(r, 20));
    expect(container.textContent).toMatch(/The mouse-side chip's clock leads the main chip's/);
  });

  it('does not offer Start for a clip that is not loaded', async () => {
    const { findByText, container } = mount(
      stub({
        clip: { ...(VALUES.clip as Record<string, unknown>), totalBytes: 0, state: ClipState.Idle },
      }),
    );
    await findByText('Clip playback');
    const start = [...container.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Start');
    expect(start).toBeDefined();
    expect(start!.disabled).toBe(true);
  });

  it('warns about riding only when something actually makes clip motion ride', async () => {
    // The clip bypasses riding by default, so the option being on is not enough: warning on that alone
    // told the user their clip would be swallowed when it plays perfectly well.
    const riding = mount(stub({ moveRide: 20 })).container;
    expect(riding.textContent).not.toMatch(/Movement riding is on/);

    const set = mount(stub({ moveRide: 20, clip: { ...(VALUES.clip as object), ride: true } }));
    expect((await set.findByText(/Movement riding is on/)).textContent).not.toMatch(/rendering/);
    cleanup();

    // An armed profile makes the rendered cursor motion ride whatever the clip's setting says.
    const armed = { mode: RenderMode.Despiked, full: false, ready: true };
    const rendered = mount(stub({ moveRide: 20, render: armed }));
    expect((await rendered.findByText(/Movement riding is on/)).textContent).toMatch(/rendering motion/);
    expect(rendered.container.textContent).toMatch(/Wheel and pan motion rides a native report/);
    cleanup();

    // Full rendering takes the rendered stream off the ride, so an armed profile alone warns of nothing.
    const full = mount(stub({ moveRide: 20, render: { ...armed, full: true } })).container;
    expect(full.textContent).not.toMatch(/Movement riding is on/);
    cleanup();

    // Until the render poll has answered, where the cursor motion goes is unknown, so nothing is claimed.
    const unknown = mount(
      stub({ moveRide: 20, render: null, clip: { ...(VALUES.clip as object), ride: true } }),
    ).container;
    expect(unknown.textContent).not.toMatch(/Movement riding is on/);
  });
});
