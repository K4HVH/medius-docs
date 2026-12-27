import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot, createSignal } from 'solid-js';
import { KEEPALIVE_MS, SILENCE_CLEAR_MS, createPoller } from '../../src/app/pages/dashboard/poll';
import { QueryTimeoutError, type SerialLink, UnreadableReplyError } from '../../src/dashboard/serial';

// A link stub that counts calls per query and resolves on demand, so a test can drive the poller's
// scheduling without a serial port.
const makeLink = () => {
  const calls = { health: 0, locks: 0, emit: 0 };
  return {
    calls,
    link: {
      queryHealth: async () => {
        calls.health++;
        return { linkUp: true } as never;
      },
      queryLocks: async () => {
        calls.locks++;
        return { entries: [] } as never;
      },
      queryEmitPace: async () => {
        calls.emit++;
        return { mode: 0, fixedHz: 0, resolvedHz: 0 } as never;
      },
    } as unknown as SerialLink,
  };
};

// Let the poller's pending promise chain settle without advancing wall-clock time.
const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

describe('dashboard poller', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('keeps the keepalive faster than the box clears its state', () => {
    // Every Control-tab feature is dropped by the box after this long with no inbound frame, so
    // this is a correctness bound, not a display preference.
    expect(KEEPALIVE_MS).toBeLessThan(SILENCE_CLEAR_MS);
  });

  it('shares one query across every subscriber of the same value', async () => {
    const { calls, link } = makeLink();
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link);
      poller.subscribe('health', 1000);
      poller.subscribe('health', 1000);
      poller.subscribe('health', 1000);
      await settle();
      // Three cards asking for health is still one round trip, not three.
      expect(calls.health).toBe(1);
      dispose();
    });
  });

  it('runs at the shortest interval any subscriber asked for', async () => {
    const { calls, link } = makeLink();
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link);
      poller.subscribe('locks', 4000);
      poller.subscribe('locks', 200);
      await settle();
      const first = calls.locks;
      await vi.advanceTimersByTimeAsync(250);
      await settle();
      expect(calls.locks).toBeGreaterThan(first);
      dispose();
    });
  });

  it('stops querying once nothing is subscribed', async () => {
    const { calls, link } = makeLink();
    await createRoot(async (outer) => {
      const poller = createPoller(() => link);
      let drop = () => {};
      createRoot((inner) => {
        poller.subscribe('emit', 100);
        drop = inner;
      });
      await settle();
      expect(calls.emit).toBeGreaterThan(0);
      await vi.advanceTimersByTimeAsync(250);
      await settle();
      expect(calls.emit).toBeGreaterThan(1);
      // Unmounting the only card that wanted this value must end its round trips, not leave a
      // timer running for a card that no longer exists.
      drop();
      await settle();
      const after = calls.emit;
      await vi.advanceTimersByTimeAsync(1000);
      await settle();
      expect(calls.emit).toBe(after);
      outer();
    });
  });

  it('does not query while the link is null', async () => {
    const { calls, link } = makeLink();
    const [live, setLive] = createSignal(false);
    await createRoot(async (dispose) => {
      const poller = createPoller(() => (live() ? link : null));
      poller.subscribe('health', 100);
      await settle();
      expect(calls.health).toBe(0);
      setLive(true);
      await vi.advanceTimersByTimeAsync(150);
      await settle();
      expect(calls.health).toBeGreaterThan(0);
      dispose();
    });
  });

  it('drops cached values on reset, so one box never shows another box numbers', async () => {
    const { link } = makeLink();
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link);
      const health = poller.subscribe('health', 1000);
      await settle();
      expect(health()).not.toBeNull();
      poller.reset();
      expect(health()).toBeNull();
      dispose();
    });
  });

  it('refresh re-reads at once instead of waiting out the interval', async () => {
    const { calls, link } = makeLink();
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link);
      poller.subscribe('locks', 60_000);
      await settle();
      const before = calls.locks;
      poller.refresh('locks');
      await settle();
      expect(calls.locks).toBe(before + 1);
      dispose();
    });
  });

  it('polls health without a card asking, faster than the box clears its state', async () => {
    // The keepalive is the poller's job, not a card's.
    const { calls, link } = makeLink();
    await createRoot(async (dispose) => {
      createPoller(() => link);
      await settle();
      await vi.advanceTimersByTimeAsync(SILENCE_CLEAR_MS);
      await settle();
      expect(calls.health).toBeGreaterThan(1);
      dispose();
    });
  });

  it('a keepalive on version asks for version, never health, and reports its replies', async () => {
    const calls = { health: 0, version: 0 };
    const link = {
      queryHealth: async () => {
        calls.health++;
        return { linkUp: true } as never;
      },
      queryVersion: async () => {
        calls.version++;
        return { protoVer: 10 } as never;
      },
    } as unknown as SerialLink;
    const seen: boolean[] = [];
    await createRoot(async (dispose) => {
      createPoller(() => link, { keepalive: () => 'version', onKeepalive: (ok) => seen.push(ok) });
      await settle();
      await vi.advanceTimersByTimeAsync(KEEPALIVE_MS * 2);
      await settle();
      expect(calls.health).toBe(0);
      expect(calls.version).toBeGreaterThan(2);
      expect(seen).toEqual(Array(calls.version).fill(true));
      dispose();
    });
  });

  it('moves the keepalive onto version when the box turns out to be on another wire', async () => {
    const calls = { health: 0, version: 0 };
    const link = {
      queryHealth: async () => {
        calls.health++;
        return { linkUp: true } as never;
      },
      queryVersion: async () => {
        calls.version++;
        return { protoVer: 10 } as never;
      },
    } as unknown as SerialLink;
    await createRoot(async (dispose) => {
      const [key, setKey] = createSignal<'health' | 'version'>('health');
      createPoller(() => link, { keepalive: key });
      await settle();
      setKey('version');
      await settle();
      const healths = calls.health;
      await vi.advanceTimersByTimeAsync(KEEPALIVE_MS * 3);
      await settle();
      expect(calls.version).toBeGreaterThan(2);
      expect(calls.health).toBe(healths);
      dispose();
    });
  });

  it('a keepalive that keeps its key restarts nothing when what it is read from changes', async () => {
    const calls = { health: 0 };
    const link = {
      queryHealth: async () => {
        calls.health++;
        return { linkUp: true } as never;
      },
    } as unknown as SerialLink;
    await createRoot(async (dispose) => {
      const [v, setV] = createSignal(0);
      createPoller(() => link, { keepalive: () => (v() >= 0 ? 'health' : 'version') });
      await settle();
      const first = calls.health;
      for (let i = 1; i <= 5; i++) setV(i);
      await settle();
      expect(calls.health).toBe(first);
      dispose();
    });
  });

  it('moves the keepalive when the box it reads changes wire', async () => {
    const calls = { health: 0, version: 0 };
    const link = {
      queryHealth: async () => {
        calls.health++;
        return { linkUp: true } as never;
      },
      queryVersion: async () => {
        calls.version++;
        return { protoVer: 10 } as never;
      },
    } as unknown as SerialLink;
    await createRoot(async (dispose) => {
      const [key, setKey] = createSignal<'health' | 'version'>('version');
      createPoller(() => link, { keepalive: key });
      await settle();
      expect(calls.health).toBe(0);
      setKey('health');
      await settle();
      const versions = calls.version;
      await vi.advanceTimersByTimeAsync(KEEPALIVE_MS * 3);
      await settle();
      expect(calls.health).toBeGreaterThan(2);
      expect(calls.version).toBe(versions);
      dispose();
    });
  });

  it('floors an interval a caller asks to be faster than', async () => {
    const { calls, link } = makeLink();
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link);
      poller.subscribe('locks', 0);
      await settle();
      await vi.advanceTimersByTimeAsync(50);
      await settle();
      // A zero interval would busy-poll the link; the floor keeps one 50 ms window to one query.
      expect(calls.locks).toBe(1);
      dispose();
    });
  });

  it('never shows one box a value that was in flight to another', async () => {
    // The reply for box A can land after the link has already been swapped for box B. Writing it
    // then would put A's numbers on screen while connected to B.
    let resolveA: ((v: unknown) => void) | null = null;
    const linkA = {
      queryLocks: () =>
        new Promise((r) => {
          resolveA = r;
        }),
    } as unknown as SerialLink;
    const linkB = { queryLocks: async () => ({ entries: ['B'] }) } as unknown as SerialLink;

    const [which, setWhich] = createSignal(linkA);
    await createRoot(async (dispose) => {
      const poller = createPoller(() => which());
      const locks = poller.subscribe('locks', 10_000);
      await settle();
      setWhich(linkB);
      resolveA?.({ entries: ['A'] });
      await settle();
      expect(locks()).toBeNull();
      dispose();
    });
  });

  it('an unsubscribe during an in-flight query ends the loop', async () => {
    // The stub in the other tests resolves immediately, so the subscriber is always dropped
    // between ticks and the in-flight case never runs.
    let release: ((v: unknown) => void) | null = null;
    let calls = 0;
    const link = {
      queryLocks: () => {
        calls++;
        return new Promise((r) => {
          release = r;
        });
      },
    } as unknown as SerialLink;

    await createRoot(async (outer) => {
      const poller = createPoller(() => link);
      let drop = () => {};
      createRoot((inner) => {
        poller.subscribe('locks', 50);
        drop = inner;
      });
      await settle();
      expect(calls).toBe(1);
      drop();
      release?.({ entries: [] });
      await settle();
      await vi.advanceTimersByTimeAsync(500);
      await settle();
      expect(calls).toBe(1);
      outer();
    });
  });

  it('leaves the unreadable flag as it was across a reply that never came', async () => {
    let fail: Error = new Error('no reply from the box before the query timed out');
    const link = {
      queryHealth: async () => ({ linkUp: true }) as never,
      queryClip: async () => {
        throw fail;
      },
    } as unknown as SerialLink;
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link);
      poller.subscribe('clip', 1000);
      const unreadable = poller.unreadable('clip');
      await settle();
      // A timeout says nothing about the layout, before an unreadable reply or after one.
      expect(unreadable()).toBe(false);
      fail = new UnreadableReplyError('the CLIP query');
      vi.advanceTimersByTime(1000);
      await settle();
      expect(unreadable()).toBe(true);
      fail = new Error('no reply from the box before the query timed out');
      vi.advanceTimersByTime(1000);
      await settle();
      expect(unreadable()).toBe(true);
      dispose();
    });
  });

  it('a slow reply does not stack overlapping queries', async () => {
    // The old cards used setInterval around an async refresh, so a reply slower than the interval
    // left several in flight at once and an older one could land last with a stale value.
    const REPLY_MS = 300;
    const INTERVAL_MS = 100;
    let inFlight = 0;
    let maxInFlight = 0;
    let starts = 0;
    const link = {
      queryLocks: async () => {
        starts++;
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise<void>((r) => setTimeout(r, REPLY_MS));
        inFlight--;
        return { entries: [] } as never;
      },
    } as unknown as SerialLink;

    await createRoot(async (dispose) => {
      const poller = createPoller(() => link);
      poller.subscribe('locks', INTERVAL_MS);
      await settle();
      await vi.advanceTimersByTimeAsync(2000);
      await settle();
      expect(maxInFlight).toBe(1);
      // 2000 ms of 300 ms replies spaced 100 ms apart is at most 6 round trips; firing every
      // 100 ms regardless would be 20.
      expect(starts).toBeLessThanOrEqual(6);
      expect(starts).toBeGreaterThan(1);
      dispose();
    });
  });

  it('keeps the box hearing from a hidden page, whose own timers run too rarely', async () => {
    const workers: { onmessage: (() => void) | null; ended: boolean }[] = [];
    vi.stubGlobal(
      'Worker',
      class {
        onmessage: (() => void) | null = null;
        ended = false;
        constructor() {
          workers.push(this);
        }
        terminate() {
          this.ended = true;
        }
      },
    );
    const { calls, link } = makeLink();
    const [which, setWhich] = createSignal<SerialLink | null>(link);
    await createRoot(async (dispose) => {
      createPoller(() => which());
      await settle();
      expect(calls.health).toBe(1);
      // No page timer runs from here on.
      workers[0].onmessage?.();
      workers[0].onmessage?.();
      expect(calls.health).toBe(3);
      setWhich(null);
      workers[0].onmessage?.();
      expect(calls.health).toBe(3);
      dispose();
      expect(workers.map((w) => w.ended)).toEqual([true]);
    });
    vi.unstubAllGlobals();
  });

  it('reports each keepalive: a reply as answered, a timeout as missed', async () => {
    let fail = false;
    const link = {
      queryHealth: async () => {
        if (fail) throw new QueryTimeoutError();
        return { linkUp: true } as never;
      },
    } as unknown as SerialLink;
    const seen: boolean[] = [];
    await createRoot(async (dispose) => {
      createPoller(() => link, { onKeepalive: (ok) => seen.push(ok) });
      await settle();
      fail = true;
      await vi.advanceTimersByTimeAsync(KEEPALIVE_MS);
      await settle();
      expect(seen).toEqual([true, false]);
      dispose();
    });
  });

  it('a reply in a layout this page cannot read still counts as answered', async () => {
    const link = {
      queryHealth: async () => {
        throw new UnreadableReplyError('HEALTH');
      },
    } as unknown as SerialLink;
    const seen: boolean[] = [];
    await createRoot(async (dispose) => {
      createPoller(() => link, { onKeepalive: (ok) => seen.push(ok) });
      await settle();
      expect(seen).toEqual([true]);
      dispose();
    });
  });

  it('reports nothing without a link, or for a reply that lands after the link changed', async () => {
    let failA: ((e: Error) => void) | null = null;
    const linkA = {
      queryHealth: () =>
        new Promise((_, reject) => {
          failA = reject;
        }),
    } as unknown as SerialLink;
    const [which, setWhich] = createSignal<SerialLink | null>(null);
    const seen: boolean[] = [];
    await createRoot(async (dispose) => {
      const poller = createPoller(() => which(), { onKeepalive: (ok) => seen.push(ok) });
      await vi.advanceTimersByTimeAsync(KEEPALIVE_MS * 2);
      expect(seen).toEqual([]);
      setWhich(linkA);
      poller.reset();
      await settle();
      setWhich(null);
      failA?.(new QueryTimeoutError());
      await settle();
      expect(seen).toEqual([]);
      dispose();
    });
  });

  it('peek reads a value without asking for it, and sees what a subscriber reads', async () => {
    const { calls, link } = makeLink();
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link);
      const locks = poller.peek('locks');
      await vi.advanceTimersByTimeAsync(5000);
      expect(calls.locks).toBe(0);
      expect(locks()).toBeNull();
      poller.subscribe('locks', 1000);
      await settle();
      expect(locks()).toEqual({ entries: [] });
      dispose();
    });
  });

  it('reports only the keepalive, however many other values are read', async () => {
    let failLocks = false;
    const link = {
      queryHealth: async () => ({ linkUp: true }) as never,
      queryLocks: async () => {
        if (failLocks) throw new QueryTimeoutError();
        return { entries: [] } as never;
      },
    } as unknown as SerialLink;
    const seen: boolean[] = [];
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link, { onKeepalive: (ok) => seen.push(ok) });
      poller.subscribe('locks', 100);
      await vi.advanceTimersByTimeAsync(300);
      failLocks = true;
      await vi.advanceTimersByTimeAsync(150);
      // One health read in 450 ms.
      expect(seen).toEqual([true]);
      dispose();
    });
  });

  it('a reply to a read the poller has since restarted reports nothing', async () => {
    let fail: ((e: Error) => void) | null = null;
    const link = {
      queryHealth: () =>
        new Promise((_, reject) => {
          fail = reject;
        }),
    } as unknown as SerialLink;
    const seen: boolean[] = [];
    await createRoot(async (dispose) => {
      const poller = createPoller(() => link, { onKeepalive: (ok) => seen.push(ok) });
      await settle();
      const stale = fail!;
      poller.reset();
      await settle();
      stale(new QueryTimeoutError());
      await settle();
      expect(seen).toEqual([]);
      dispose();
    });
  });

  it('runs no timer without a link, and reads as soon as one comes', async () => {
    const { calls, link } = makeLink();
    await createRoot(async (dispose) => {
      const [current, setCurrent] = createSignal<SerialLink | null>(null);
      const poller = createPoller(current);
      poller.subscribe('locks', 500);
      await settle();
      expect(vi.getTimerCount()).toBe(0);
      await vi.advanceTimersByTimeAsync(10_000);
      expect(vi.getTimerCount()).toBe(0);
      setCurrent(link);
      await settle();
      expect(calls.health).toBe(1);
      expect(calls.locks).toBe(1);
      dispose();
    });
  });

  it('keeps reading after a reply lands once the link has gone, when the link comes back', async () => {
    let release = () => {};
    let reads = 0;
    const link = {
      queryHealth: () => {
        reads++;
        return new Promise((r) => (release = () => r({ linkUp: true })));
      },
    } as unknown as SerialLink;
    await createRoot(async (dispose) => {
      const [current, setCurrent] = createSignal<SerialLink | null>(link);
      createPoller(current);
      await settle();
      expect(reads).toBe(1);
      setCurrent(null);
      release();
      await settle();
      setCurrent(link);
      await settle();
      await vi.advanceTimersByTimeAsync(KEEPALIVE_MS * 2);
      expect(reads).toBeGreaterThan(1);
      dispose();
    });
  });
});
