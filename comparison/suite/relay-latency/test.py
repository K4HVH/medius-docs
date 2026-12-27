"""Native report latency through the box: from the sim queueing a native report to the PC holding the clone's copy,
every report, on the PC's USB bus.

The sim plays a 16-bit mouse whose Y field counts 1..200, queueing a report every 1001, 2002, 4004 or 8008 us and
declaring bInterval 1, 2, 4 or 8: a clock 1,000 ppm slow against the PC's, so every phase of the poll is measured
once per 1,000 reports. The sim's control link replies at its 1 ms edges with its pump tick, and the USB monitor
times queries and replies on the clock the clone's reports are timed on. That places each edge on the PC's clock
(`ppm`, within +-`band_us`, `drift_us` over the capture) and each report's queue time on the sim's clock (`fit_us`).
Latency per report = its completion on the clone's interrupt IN - the moment the sim queued it. The capture starts
once the sim holds no queued report (`drained_after_s`). `device_queue_max` 2 means the box stopped taking native
reports as fast as the sim made them; reports queued behind an unread one are left out and counted
(`queued_behind`), and `intervals_held_back` counts the intervals a full queue skipped.
Natively a report waits for the PC's poll: half a poll interval on average."""
import struct
import time

import numpy as np

from medius_compare import capture, queue_clock, wire
from medius_compare.devices import usb_nodes
from medius_shapes import scripted

SEQ = 200
SECS = 24.0
LEGS = {"1000": (0x7240, 1001), "500": (0x7241, 2002), "250": (0x7242, 4004), "125": (0x7243, 8008)}
SETTLE_S = 2.5


def _records():
    return [(1, scripted.mouse(0, i + 1)) for i in range(SEQ)]


def _shape(pid, iv):
    return lambda: scripted.scripted_mouse(pid, _records(), interval_us=iv)


SHAPES = {f"slow-clock-mouse-{leg}": _shape(*spec) for leg, spec in LEGS.items()}


def _drained(ctx, secs=15.0):
    link = ctx.sim()
    try:
        t0 = time.monotonic()
        while time.monotonic() - t0 < secs:
            d = link.diag()
            if d and d["ring_used"] == 0:
                return round(time.monotonic() - t0, 2)
    finally:
        link.close()
    return None


def _analyse(events, sim_dev, clone, iv):
    clock = queue_clock.Queued(events, sim_dev, iv, SEQ)
    lat, ticks, timed, untimed, behind = [], [], [], [], 0
    for e in events:
        if e.dev != clone or e.kind != "C" or e.xfer != 1 or not e.ep & 0x80 or len(e.data) < 5:
            continue
        y = struct.unpack_from("<h", e.data, 3)[0]
        if not 1 <= y <= SEQ:
            continue
        k = clock.report(e.ts, y - 1)
        if k is None:
            untimed.append(e.ts)
            continue
        ticks.append(k)
        timed.append(e.ts)
        if clock.behind(k):
            behind += 1
            continue
        lat.append(e.ts - clock.at(k))
    ticks = np.array(ticks)
    lat = np.array(lat)
    span = np.arange(ticks.min(), ticks.max() + 1) if len(ticks) else np.array([])
    uniq, counts = np.unique(ticks, return_counts=True)
    inside = sum(1 for x in untimed if timed and timed[0] < x < timed[-1])
    return lat, {"clock": clock.clock, "reports": int(len(ticks)), "queued_behind": behind,
                 "outside_fit": len(untimed), "untimed_inside": inside,
                 "missing": int(len(span) - len(uniq) - inside), "repeated": int(np.sum(counts - 1)),
                 "device_queue_max": clock.ring_max}


def _summary(lat):
    if not len(lat):
        return {}
    q = lambda p: round(float(np.percentile(lat, p)), 1)  # noqa: E731
    edges = np.arange(0, float(np.max(lat)) + 50, 25.0)
    hist, _ = np.histogram(lat, bins=edges)
    return {"min": q(0), "p1": q(1), "p5": q(5), "p50": q(50),
            "mean": round(float(np.mean(lat)), 1), "p95": q(95), "p99": q(99), "p999": q(99.9), "max": q(100),
            "sd": round(float(np.std(lat)), 1), "n": int(len(lat)), "hist_25us": [int(h) for h in hist]}


def _hidraw(nodes):
    for n in nodes:
        if "hidraw" in n:
            return n
    raise RuntimeError("the clone has no hidraw node")


def _leg(ctx, leg):
    _, iv = LEGS[leg]
    p = ctx.device(leg)
    time.sleep(SETTLE_S)
    rc = capture.RawCap(_hidraw(usb_nodes(p.usb)))
    try:
        time.sleep(2.0)
        waited = _drained(ctx)
        link = ctx.sim()
        try:
            _, sim_dev = wire.resolve(link.port)
            _, clone = wire.resolve(p.usb)
            with wire.Wire([p.usb, link.port], keep=256) as w:
                time.sleep(0.2)
                with queue_clock.Sampler(link) as smp:
                    time.sleep(SECS)
                time.sleep(0.3)
        finally:
            link.close()
        raws = rc.take()
    finally:
        rc.close()
    lat, r = _analyse(w.events, sim_dev, clone, iv)
    r.update(leg=leg, interval_us=iv, drained_after_s=waited, queries=smp.sent, queries_unanswered=smp.lost,
             hidraw_reports=len(raws), latency_us=_summary(lat))
    L, c = r["latency_us"], r["clock"]
    ctx.log(f"{leg}: n={L.get('n')} min={L.get('min')} p50={L.get('p50')} p95={L.get('p95')} max={L.get('max')} us "
            f"| queue_max={r['device_queue_max']} behind={r['queued_behind']} missing={r['missing']} "
            f"repeated={r['repeated']} | ppm={c['ppm']} band=+-{c['band_us']} fit=+-{c['fit_us']}")
    return r


def run(ctx):
    return {"secs": SECS, "results": [_leg(ctx, leg) for leg in LEGS]}
