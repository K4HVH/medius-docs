"""Whether a stream of native input tells a program what is already held as the stream opens.

A mouse holding its left button, a boot keyboard holding 'a', and a generic HID pad holding its first button with its
left stick half right: held for 1.5 s and let go for 0.5 s, with no report in between. Five times per control, 0.2 s
after the PC got the press, the program opens the box's stream for that control, then listens until 0.1 s after the
release. An event ahead of the release that says the control is held is the state at the start. If nothing has come by
then, it listens until 0.1 s after the next press, and a stream that misses that press too fails the test. Stock streams through km.buttons, km.keys, km.controller_buttons and km.controller_axes
(binary, 1 ms), Medius through CATCH."""
import re
import time

from medius_compare import pads
from medius_compare.capture import RawCap
from medius_compare.devices import usb_nodes
from medius_shapes import core, scripted

TRIES, HELD_MS, FREE_MS = 5, 1500, 500
OPEN_AFTER_S, AFTER_S, SETTLE_S = 0.2, 0.1, 2.5
KEY_A = 4
AT_OPEN, AT_CHANGE = "Sent as the stream opens", "Sent at the next change"
MISSED = "Press and release both missed"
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
        self.box, self.control, self.data = box, control, b""
        box.drain()
        box.send(STOCK[control][0])

    def events(self):
        self.data += self.box.drain()
        return _stock_held(self.control, self.data)

    def close(self):
        self.box.send(STOCK[self.control][1])
        time.sleep(0.05)
        self.box.drain()


class _MediusStream:
    def __init__(self, box, control):
        self.control, c, f = control, box.medius.Class, box.medius.CatchFilter
        watch = f.watch_pad_axes() if control == "pad-stick" else f.watch_class(
            {"button": c.BUTTON, "key": c.KEY, "pad-button": c.PAD_BUTTON}[control])
        self.stream, self.got = box.device.catch_events([watch]), []

    def events(self):
        self.got += iter(self.stream.try_recv, None)
        return _medius_held(self.control, self.got)

    def close(self):
        with self.stream:
            pass


def _wait(cap, held, want):
    """Wait for a report from the clone with the control as wanted. The device reports only its changes."""
    end = time.monotonic() + 2 * (HELD_MS + FREE_MS) / 1000
    while time.monotonic() < end:
        if any(held(d) == want for _, d in cap.take()):
            return
        time.sleep(0.005)
    raise RuntimeError("the clone's reports stopped")


def _wait_past(cap, held, want):
    _wait(cap, held, want)
    time.sleep(AFTER_S)


def _outcome(stream, next_press):
    """What a stream's events, up to the release, said of the control as the stream opened."""
    events = stream.events()
    if False in events:
        return AT_OPEN if events[0] else AT_CHANGE
    if events:
        raise RuntimeError("the stream has no event for the release")
    next_press()
    if stream.events() != [True]:
        raise RuntimeError("the stream has no event for the next press")
    return MISSED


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
                _wait_past(cap, held, False)
                got.append(_outcome(stream, lambda: _wait_past(cap, held, True)))
            finally:
                stream.close()
    finally:
        cap.close()
    worst = max(got, key=(AT_OPEN, AT_CHANGE, MISSED).index)
    return {"at_open": got.count(AT_OPEN), "tries": TRIES, "outcome": worst}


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
