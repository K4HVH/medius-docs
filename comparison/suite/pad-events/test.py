"""A pad's native input read back by a program: how long after a change its event arrives, and whether every change
has one.

A generic HID pad reporting every 4.004 ms, so its reports fall at every phase of a box's cycle. In turn its left stick
X jumps between half left and half right and its first button goes down and up, one change every 5 reports, with the
right stick's Y moving in every report. Both boxes send every button and stick event at once for 24 s: stock's
km.controller_buttons and km.controller_axes streams in binary mode at a 1 ms period, Medius CATCH on pad buttons and
axes. Timed from the emulator queueing the report that holds the change to the last byte of its event reaching the PC
on the control port. The reports themselves are timed the same way to the PC's USB bus."""
import time

from medius_compare import pads, queue_clock, stats, wire

IV, SEQ, SECS = 4004, 20, 24.0
# The record each change is made in, by the event's kind and whether the control went on (down, or right).
CHANGES = {("axis", True): 5, ("button", True): 10, ("axis", False): 15, ("button", False): 0}


def _state(k):
    return pads.State(0.5 if 5 <= k < 15 else -0.5, 0.0, k >= 10, 0)


SHAPES = {"pad-hid-changing": lambda: pads.PADS["hid"].shape(seq=SEQ, interval_us=IV, state=_state)}


def _subscribe(box):
    """Start the box's event streams; returns what stops them."""
    if box.kind == "stock":
        box.send("km.controller_buttons(2,1)")
        box.send("km.controller_axes(2,1)")

        def stop():
            box.send("km.controller_buttons(0)")
            box.send("km.controller_axes(0)")
            time.sleep(0.1)
            box.drain()
        return stop
    m = box.medius
    return box.device.catch_events([m.CatchFilter.watch_class(m.Class.PAD_BUTTON),
                                    m.CatchFilter.watch_pad_axes()]).close


def _changes(events):
    """(ts, kind, on) of each event on the first button or the left stick's X. An event that repeats a state belongs
    to the same change, whose first event counts."""
    return [(ts, kind, value > 0) for ts, kind, control, value in events if kind == "button" or control == 12]


def _judge(clock, reports, changes):
    """Latencies in seconds of the reports and of each kind of change, and the changes reported of those made."""
    seen = [(ts, k) for ts, number in reports for k in [clock.report(ts, number)] if k is not None]
    first, last = min(k for _, k in seen) + SEQ, max(k for _, k in seen) - SEQ
    out = {"reports": stats.summary([(ts - clock.at(k)) / 1e6 for ts, k in seen if not clock.behind(k)])}
    for kind in ("button", "axis"):
        records = {r for (of, _), r in CHANGES.items() if of == kind}
        got = {}
        for ts, of, on in changes:
            k = clock.report(ts, CHANGES[of, on]) if of == kind else None
            if k is not None and first <= k <= last:
                got.setdefault(k, (ts - clock.at(k)) / 1e6)
        out[kind] = {**stats.summary(list(got.values())), "reported": len(got),
                     "made": sum(k % SEQ in records for k in range(first, last + 1))}
    return out


def run(ctx):
    pad = pads.PADS["hid"]
    usb = pads.present(ctx, "pad")
    link = ctx.sim()
    try:
        _, sim_dev = wire.resolve(link.port)
        with pads.polled(usb):
            stop = _subscribe(ctx.box)
            try:
                time.sleep(1.0)
                with wire.Wire([usb, link.port, ctx.box.port], keep=4096) as w:
                    time.sleep(0.2)
                    with queue_clock.Sampler(link):
                        time.sleep(SECS)
                    time.sleep(0.3)
            finally:
                stop()
    finally:
        link.close()
    clone, _, port = w.devs
    clock = queue_clock.Queued(w.events, sim_dev, IV, SEQ)
    read = [(ts, pad.read(d)) for ts, d in wire.reports(w.events, clone, pad.ep)]
    decode = pads.stock_events if ctx.box_name == "stock" else pads.medius_events
    r = _judge(clock, [(ts, x.number) for ts, x in read if x and x.number is not None],
               _changes(decode(pads.from_port(w.events, port))))
    r["clock"] = clock.clock
    ctx.log(str(r))
    return r
