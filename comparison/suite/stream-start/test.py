"""Whether a stream of native input tells a program what is already held as the stream opens.

A mouse holding its left button, a boot keyboard holding 'a', and a generic HID pad holding its first button with its
left stick half right: held for 1.5 s and let go for 0.5 s, with no report in between. Five times per control, 0.2 s
after the PC got the press, the program opens the box's stream for that control, then listens until 0.1 s after the
release. An event ahead of the release that says the control is held is the state at the start. A stream whose release
never comes fails the test. Stock streams through km.buttons, km.keys, km.controller_buttons and km.controller_axes
(binary, 1 ms), Medius through CATCH."""
import re
import time

from medius_compare import pads
from medius_compare.capture import RawCap
from medius_compare.devices import usb_nodes
from medius_shapes import core, scripted

TRIES, HELD_MS, FREE_MS = 5, 1500, 500
OPEN_AFTER_S, AFTER_RELEASE_S, SETTLE_S = 0.2, 0.1, 2.5
KEY_A = 4
AT_OPEN, AT_CHANGE = "Sent as the stream opens", "Sent at the next change"
HID_PAD = pads.PADS["hid"]


def _script(held, free):
    return [(1, held), (HELD_MS - 1, b""), (1, free), (FREE_MS - 1, b"")]


def _pad():
    held = pads.AT_REST._replace(lx=0.5, first=True)
    records = _script(HID_PAD.report(0, held), HID_PAD.report(0, pads.AT_REST))
    return HID_PAD.personality(core.Pump(HID_PAD.ep, 1000, core.GEN_SCRIPT), core.script(records))


def _mouse():
    return scripted.scripted_mouse(0x7244, _script(scripted.mouse(buttons=1), scripted.mouse()))


def _keyboard():
    return scripted.scripted_keyboard(0x7245, _script(scripted.keys(KEY_A), scripted.keys()))


SHAPES = {"mouse-holding": _mouse, "keyboard-holding": _keyboard, "pad-holding": _pad}

# Each control's leg, and whether a report from the clone has it held.
CONTROLS = {
    "button": ("mouse", lambda d: d[0] & 1 == 1),
    "key": ("keyboard", lambda d: KEY_A in d[2:8]),
    "pad-button": ("pad", lambda d: HID_PAD.read(d).state.first),
    "pad-stick": ("pad", lambda d: HID_PAD.read(d).state.lx > 0.25),
}

# Stock's command that opens each stream and the one that ends it.
STOCK = {"button": ("km.buttons(1)", "km.buttons(0)"), "key": ("km.keys(1)", "km.keys(0)"),
         "pad-button": ("km.controller_buttons(2,1)", "km.controller_buttons(0)"),
         "pad-stick": ("km.controller_axes(2,1)", "km.controller_axes(0)")}


def _stock_held(control, data):
    """What each of stock's events in `data` says of the control: held or not."""
    if control == "button":
        return [m[1][0] & 1 == 1 for m in re.finditer(rb"km\.([\x00-\x1f])\r\n", data, re.S)]
    if control == "key":
        return [m[1] != b"\0" for m in re.finditer(rb"\xde\xad\x03\x00\x53\x02" + bytes([KEY_A]) + rb"(.)", data, re.S)]
    if control == "pad-button":
        return [value > 0 for _, kind, _, value in pads.stock_events([(0, data)]) if kind == "button"]
    return [value > pads.STICK // 4 for _, kind, axis, value in pads.stock_events([(0, data)])
            if kind == "axis" and axis == 12]


def _medius_held(control, events):
    """What each of Medius's events says of the control: held or not."""
    if control == "pad-stick":
        return [e.pad_axes.left_x > pads.STICK // 4 for e in events if e.pad_axes]
    return [bool(e.usages.usages) for e in events if e.usages]


class _StockStream:
    def __init__(self, box, control):
        self.box, self.control = box, control
        box.drain()
        box.send(STOCK[control][0])

    def end(self):
        got = _stock_held(self.control, self.box.drain())
        self.box.send(STOCK[self.control][1])
        time.sleep(0.05)
        self.box.drain()
        return got


class _MediusStream:
    def __init__(self, box, control):
        self.control, c, f = control, box.medius.Class, box.medius.CatchFilter
        watch = f.watch_pad_axes() if control == "pad-stick" else f.watch_class(
            {"button": c.BUTTON, "key": c.KEY, "pad-button": c.PAD_BUTTON}[control])
        self.stream = box.device.catch_events([watch])

    def end(self):
        with self.stream:
            return _medius_held(self.control, list(iter(self.stream.try_recv, None)))


def _wait(cap, held, want):
    """Wait for a report from the clone with the control as wanted. The device reports only its changes."""
    end = time.monotonic() + 2 * (HELD_MS + FREE_MS) / 1000
    while time.monotonic() < end:
        if any(held(d) == want for _, d in cap.take()):
            return
        time.sleep(0.005)
    raise RuntimeError("the clone's reports stopped")


def _started(events):
    """Whether a stream's events, up to the release, began with the control held."""
    if False not in events:
        raise RuntimeError("the stream has no event for the release")
    return events[0]


def _control(box, usb, control):
    held = CONTROLS[control][1]
    cap = RawCap(next(n for n in usb_nodes(usb) if "hidraw" in n))
    got = []
    try:
        for _ in range(TRIES):
            _wait(cap, held, True)
            time.sleep(OPEN_AFTER_S)
            stream = (_StockStream if box.kind == "stock" else _MediusStream)(box, control)
            try:
                _wait(cap, held, False)
                time.sleep(AFTER_RELEASE_S)
            finally:
                events = stream.end()
            got.append(_started(events))
    finally:
        cap.close()
    return {"at_open": sum(got), "tries": TRIES, "outcome": AT_OPEN if all(got) else AT_CHANGE}


def run(ctx):
    out, shown = {}, None
    for control, (leg, _) in CONTROLS.items():
        usb = ctx.device(leg).usb
        if leg != shown:
            time.sleep(SETTLE_S)
            shown = leg
        out[control] = _control(ctx.box, usb, control)
        ctx.log(f"{control}: {out[control]}")
    return out
