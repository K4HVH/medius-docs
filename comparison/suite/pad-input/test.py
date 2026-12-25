"""What a program can do to a controller in play, and what it leaves of the player's input.

Four scripted pads (medius_compare.pads), each reporting every 4 ms and moving its left stick, right trigger and first
face button in a set pattern, with a number in every report. All timing and bytes come from the PC's USB bus, with the
pad's input nodes held open so the PC polls it. Per pad:
  idle   10 s with no command
  load   10 s with a new left stick X every millisecond (stock km.controller_state, Medius a plain MOVE on a locked
         axis)
  jobs   one command at a time, 0.3 s to take effect, then 1.2 s of reports: each must say what was commanded and be
         the native report in everything else. Commands are sent again every 200 ms, since stock hands a pad back a
         second after the last km.controller_state.
In idle and load a native report counts as whole when it came with every control as the pad sent it. In load its left
stick X has to be within the values commanded. A report that never arrives, or arrives twice and is wrong once, isn't
whole. A pad the box doesn't clone counts as every report lost."""
import time

from medius_compare import pads, wire
from medius_compare.devices import LegUnavailable

STREAM_S, JOB_SETTLE_S, JOB_S, AGAIN_S = 10.0, 0.3, 1.2, 0.2
STICK, TRIGGER = 0.2, 0.4
LOAD = range(1000, 11000, 10)       # the left stick X of each command in turn
SHAPES = {f"pad-{kind}": pad.shape for kind, pad in pads.PADS.items()}

JOBS = {
    "stick": (lambda c: c.stick(STICK), lambda s: s._replace(lx=STICK)),
    "trigger": (lambda c: c.trigger(TRIGGER), lambda s: s._replace(rt=TRIGGER)),
    "press": (lambda c: c.press_other(), lambda s: s._replace(others=1)),
    "hold": (lambda c: c.press_first(), lambda s: s._replace(first=True)),
    "together": (lambda c: c.together(STICK, TRIGGER), lambda s: s._replace(lx=STICK, rt=TRIGGER, others=1)),
    "block-stick": (lambda c: c.block_stick(), lambda s: s._replace(lx=0.0)),
    "block-right": (lambda c: c.block_right(), lambda s: s._replace(lx=min(s.lx, 0.0))),
    "block-trigger": (lambda c: c.block_trigger(), lambda s: s._replace(rt=0.0)),
    "block-button": (lambda c: c.block_first(), lambda s: s._replace(first=False)),
}


def _every(secs, period, act):
    """Call act(i) every `period` seconds for `secs`; returns how many calls."""
    t0, i = time.monotonic(), 0
    while (due := t0 + i * period) < t0 + secs:
        time.sleep(max(0.0, due - time.monotonic()))
        act(i)
        i += 1
    time.sleep(max(0.0, t0 + secs - time.monotonic()))
    return i


def _nominal(secs):
    return round(secs * 1e6 / pads.REPORT_US)


def _uncloned(error):
    lost = {"native": _nominal(STREAM_S), "whole": 0, "uneven": _nominal(STREAM_S)}
    return {"cloned": False, "error": error, "idle": lost, "load": lost,
            "jobs": {name: {"right": 0, "of": _nominal(JOB_S)} for name in JOBS}}


def _steered(r):
    """Report `r`'s native state, its left stick X the value it says if that is one the load commands."""
    low, high = LOAD[0] / pads.STICK, LOAD[-1] / pads.STICK
    return pads.native(r.number)._replace(lx=min(max(r.state.lx, low), high))


def _stream(usb, pad, act=None):
    with wire.Wire([usb]) as w:
        if act:
            _every(JOB_SETTLE_S, 0.001, act)
        start = time.time()
        sent = _every(STREAM_S, 0.001, act) if act else time.sleep(STREAM_S)
        span = start * 1e6, time.time() * 1e6
    reports = wire.reports(w.events, w.devs[0], pad.ep)
    return {**vars(pads.tally(pad, reports, span, *([_steered] if act else []))), "sent": sent}


def _job(usb, pad, cmd, name):
    act, want = JOBS[name]
    with wire.Wire([usb]) as w:
        _every(JOB_SETTLE_S, AGAIN_S, lambda i: act(cmd))
        start = time.time()
        _every(JOB_S, AGAIN_S, lambda i: act(cmd))
        span = start * 1e6, time.time() * 1e6
    t = pads.tally(pad, wire.reports(w.events, w.devs[0], pad.ep), span, lambda r: want(pads.native(r.number)))
    return {"right": t.whole, "of": t.native, "wrong": t.wrong}


def _pad(ctx, kind):
    pad = pads.PADS[kind]
    try:
        usb = pads.present(ctx, kind)
    except LegUnavailable as e:
        return _uncloned(str(e))
    r = {"cloned": True}
    cmd = pads.commands(ctx.box, pad)
    with pads.polled(usb):
        time.sleep(0.5)
        r["first_button"] = cmd.learn()
        r["idle"] = _stream(usb, pad)
        try:
            cmd.steer_on()
            r["load"] = _stream(usb, pad, lambda i: cmd.steer(LOAD[i % len(LOAD)]))
        finally:
            cmd.clear()
        time.sleep(1.2)
        r["jobs"] = {}
        for name in JOBS:
            try:
                r["jobs"][name] = _job(usb, pad, cmd, name)
            finally:
                cmd.clear()
            time.sleep(0.3)
        if ctx.box_name == "stock":
            r["refused"] = ctx.box.drain().count(b"ERR")
    return r


def _total(counts):
    return {"right": sum(c["right"] for c in counts), "of": sum(c["of"] for c in counts)}


def run(ctx):
    got = {}
    for kind in pads.PADS:
        got[kind] = _pad(ctx, kind)
        ctx.log(f"{kind}: {got[kind]}")
    return {"pads": got, "by_pad": {kind: _total(r["jobs"].values()) for kind, r in got.items()},
            "by_job": {name: _total([r["jobs"][name] for r in got.values()]) for name in JOBS}}
