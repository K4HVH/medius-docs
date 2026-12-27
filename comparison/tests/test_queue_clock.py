"""Tests for medius_compare.queue_clock, on a made-up capture whose queue times are known."""
import math
import os
import random
import struct

import pytest

from medius_compare.wire import Event

pytest.importorskip("numpy", exc_type=ImportError)
from medius_compare import queue_clock  # noqa: E402

needs_sim_library = pytest.mark.skipif(not os.path.isdir(os.path.join(os.environ.get("SIM_LIBRARY", ""), "rig")),
                                       reason="the sim's library is not checked out beside this repo")
SIM, CLONE = 7, 9
START = 5_000_000


def capture(iv, seq, latency_us, secs=8.0, ppm=40.0, edge_us=300.0):
    """usbmon events of an emulator queueing report k at k * `iv` us on a clock `ppm` slow, answering a query at its
    next millisecond edge, and of a clone completing report k `latency_us(k)` later."""
    lk = queue_clock.sim_module("link")
    rng = random.Random(3)
    pc = lambda sim_us: START + edge_us + sim_us * (1 + ppm / 1e6)  # noqa: E731
    events, t, n = [], 2000.0, 0
    while t < secs * 1e6:
        n = (n + 1) & 0xFF
        heard = t + rng.uniform(0, 1300)
        edge = math.ceil((heard + 7 * queue_clock.BYTE_US) / 1000.0) * 1000.0
        reply = lk.frame(lk.RESP, n, struct.pack("<II", math.floor(edge / iv) + 1, 0) + bytes([0]) + bytes(27))
        events.append(Event(pc(heard), "S", 3, 0x02, SIM, 7, lk.frame(lk.DIAG, n)))
        done = pc(edge) + len(reply) * queue_clock.BYTE_US + rng.uniform(5, 40)
        events.append(Event(done, "C", 3, 0x82, SIM, len(reply), reply))
        t = edge + 60
    for k in range(int(secs * 1e6 / iv)):
        events.append(Event(pc(k * iv) + latency_us(k), "C", 1, 0x81, CLONE, 1, bytes([k % seq])))
    return sorted(events, key=lambda e: e.ts), pc


@needs_sim_library
def test_a_report_is_timed_from_the_moment_it_was_queued():
    events, _ = capture(4004, 160, lambda k: 1500 + 700 * (k % 3))
    clock = queue_clock.Queued(events, SIM, 4004, 160)
    off = []
    for e in events:
        if e.dev == CLONE:
            k = clock.report(e.ts, e.data[0])
            if k is not None:
                off.append(e.ts - clock.at(k) - (1500 + 700 * (k % 3)))
    assert len(off) > 1000 and max(abs(x) for x in off) < 60


@needs_sim_library
def test_an_event_a_whole_repeat_late_keeps_its_report():
    """An event of record 3 that comes 30 reports after it is still that pass's, not the next's."""
    events, pc = capture(4004, 160, lambda k: 1500)
    clock = queue_clock.Queued(events, SIM, 4004, 160)
    k = 3 + 160 * 5
    assert clock.report(pc((k + 30) * 4004), 3) == k
