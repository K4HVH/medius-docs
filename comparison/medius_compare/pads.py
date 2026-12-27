"""Game pads for the suite: four pads whose reports number themselves, and one set of pad commands over both boxes.

Each pad reports every 4 ms and plays the same 30 states in turn: the left stick's X half left and half right, the
right trigger at 0 and three quarters, and the pad's first face button up and down. The right stick's Y holds the
report's number, which no test commands, so a report that reaches the PC names the native report behind it. `Pad.read`
gives that number, the controls a test commands, and every other byte."""
import collections
import contextlib
import glob
import os
import struct
import time
from dataclasses import dataclass

from medius_shapes import core
from medius_shapes.personalities import sim_module

from . import frames
from .devices import usb_nodes

NUMBERS = 30        # as many 64-byte reports as the emulator's script holds
REPORT_US = 4000
SETTLE_S = 3.0
EDGE = 2            # reports a capture may hold fewer than its length has time for, by where its ends fall
NEAR = 0.02         # of full scale: what an 8-bit axis and a box's rounding leave between two values that agree
STICK, TRIGGER = 32767, 65535

State = collections.namedtuple("State", "lx rt first others")   # -1 to 1, 0 to 1, down or not, how many are down
Read = collections.namedtuple("Read", "number state still rest whole")
AT_REST = State(0.0, 0.0, False, 0)


def native(k):
    """What the pad plays in report `k`."""
    return State(0.5 if k // 5 % 2 else -0.5, 0.75 if k // 3 % 2 else 0.0, 10 <= k < 20, 0)


def _strings(*texts):
    return [bytes([4, 3, 0x09, 0x04])] + [core.sd(t) for t in texts]


def _bits(x):
    return bin(x).count("1")


def _byte(v):
    return min(255, 128 + round(128 * v))


class _Pad:
    ep = 0x81

    def shape(self, still=False, seq=NUMBERS, interval_us=REPORT_US, state=native):
        """The pad for the emulator, playing `state` of each of its `seq` reports, or numbered reports at rest."""
        records = [(1, self.report(k, AT_REST if still else state(k))) for k in range(seq)]
        return self.personality(core.Pump(self.ep, interval_us, core.GEN_SCRIPT), core.script(records))

    def matches(self, r, want):
        """Whether a report says `want` and is the native report in everything else."""
        return (r.number is not None and r.whole and abs(r.state.lx - want.lx) <= NEAR
                and abs(r.state.rt - want.rt) <= NEAR and r.state[2:] == want[2:]
                and all(abs(v) <= NEAR for v in r.still) and r.rest == self._rest(r.number))

    def _rest(self, k):
        return self.read(self.report(k, AT_REST)).rest


class _Wide(_Pad):
    """16-bit sticks: the number is the right stick's Y in steps of 1000."""

    @staticmethod
    def _mark(k):
        return -15000 + 1000 * k

    @staticmethod
    def _number(ry):
        k = round((ry + 15000) / 1000)
        return k if 0 <= k < NUMBERS and abs(ry - _Wide._mark(k)) <= 50 else None


class XInputPad(_Wide):
    kind, first, other = "xinput", 0x1000, 0x2000

    def report(self, k, s):
        buttons = (self.first if s.first else 0) | (self.other if s.others else 0)
        return struct.pack("<BBHBBhhhh6x", 0, 0x14, buttons, 0, round(255 * s.rt), round(STICK * s.lx), 0, 0,
                           self._mark(k))

    def read(self, d):
        if len(d) != 20 or d[:2] != b"\x00\x14":
            return None
        buttons, lt, rt, lx, ly, rx, ry = struct.unpack_from("<HBBhhhh", d, 2)
        return Read(self._number(ry), State(lx / STICK, rt / 255, bool(buttons & self.first),
                                            _bits(buttons & ~self.first)),
                    (ly / STICK, rx / STICK, lt / 255), bytes(d[14:]), True)

    def personality(self, pump, script):
        eps = [core.EndpointSpec(a, 3, 1, 32, n) for a, n in ((0x81, 20), (0x82, 0), (0x83, 0), (0x84, 0), (0x01, 0),
                                                              (0x02, 0), (0x03, 0))]
        ctrl = (core.ctrl_record(0xC1, 0x01, 0x0100, 0, core.XINPUT_CAPS)
                + core.ctrl_record(0xC0, 0x01, 0x0000, 0, core.XINPUT_SERIAL)
                + core.ctrl_record(0x80, 0x06, 0x0304, 0x0409, core.XINPUT_STRINGS[3]))
        return core.Personality(
            speed=core.SPEED_FULL, configs=[core.XINPUT_CFG], endpoints=eps, pump=pump, script=script, ctrl=ctrl,
            device=core.device_desc(0x045E, 0x028E, 1, mps0=8, bcd_dev=0x0114, dev_class=0xFF, dev_sub=0xFF,
                                    dev_proto=0xFF, i_man=1, i_prod=2, i_ser=3),
            strings=_strings() + core.XINPUT_STRINGS[:3], hooks=core.EnumHooks(ep0_mps=8))


class GipPad(_Wide):
    kind, first, other = "gip", 0x10, 0x20
    CONFIG = bytes.fromhex("09022000010100a0fa" "0904000002ff47d000" "07058103400004" "07050103400004")

    def report(self, k, s):
        buttons = (self.first if s.first else 0) | (self.other if s.others else 0)
        body = struct.pack("<HHHhhhh4x", buttons, 0, round(1023 * s.rt), round(STICK * s.lx), 0, 0, self._mark(k))
        return bytes([0x20, 0, k + 1, len(body)]) + body

    def read(self, d):
        if len(d) < 18 or d[0] != 0x20:
            return None
        buttons, lt, rt, lx, ly, rx, ry = struct.unpack_from("<HHHhhhh", d, 4)
        return Read(self._number(ry), State(lx / STICK, rt / 1023, bool(buttons & self.first),
                                            _bits(buttons & ~self.first)),
                    (ly / STICK, rx / STICK, lt / 1023), bytes(d[18:]), True)

    def personality(self, pump, script):
        return core.Personality(
            speed=core.SPEED_FULL, configs=[self.CONFIG], pump=pump, script=script,
            device=core.device_desc(0x045E, 0x02EA, 1, bcd_dev=0x0408, dev_class=0xFF, dev_sub=0x47, dev_proto=0xD0,
                                    i_man=1, i_prod=2, i_ser=3),
            strings=_strings("Maker", "Pad", "0001"),
            endpoints=[core.EndpointSpec(0x81, 3, 1, 64, 22), core.EndpointSpec(0x01, 3, 1, 64)])


class _Narrow(_Pad):
    """8-bit sticks: the number is the right stick's Y in steps of 7."""

    @staticmethod
    def _mark(k):
        return 20 + 7 * k

    @staticmethod
    def _number(ry):
        k = round((ry - 20) / 7)
        return k if 0 <= k < NUMBERS and abs(ry - _Narrow._mark(k)) <= 1 else None


class HidPad(_Narrow):
    """A generic HID pad: two sticks, two triggers, a hat and 16 buttons."""

    kind, first, other = "hid", 0x01, 0x02
    DESC = bytes.fromhex(
        "05010905a101" "05091901291015002501750195108102" "05010939150025073500463b016514750495018142"
        "750495018103" "6500" "0930093109320935150026ff0075089504810209330934150026ff00750895028102" "c0")

    def report(self, k, s):
        buttons = (self.first if s.first else 0) | (self.other if s.others else 0)
        return struct.pack("<HBBBBBBB", buttons, 8, _byte(s.lx), 128, 128, self._mark(k), 0, round(255 * s.rt))

    def read(self, d):
        if len(d) != 9:
            return None
        buttons, hat, lx, ly, rx, ry, lt, rt = struct.unpack("<HBBBBBBB", d)
        return Read(self._number(ry), State((lx - 128) / 128, rt / 255, bool(buttons & self.first),
                                            _bits(buttons & ~self.first)),
                    ((ly - 128) / 128, (rx - 128) / 128, lt / 255), bytes([hat & 0x0F]), True)

    def personality(self, pump, script):
        return core.Personality(
            speed=core.SPEED_FULL, device=core.device_desc(0x214E, 0x7201, 1), strings=_strings(),
            configs=[core.cfg(1, core.itf(0, 1, 3) + core.hid(len(self.DESC)) + core.ep(0x81, 16, 4))],
            hid_report=self.DESC, endpoints=[core.EndpointSpec(0x81, 3, 1, 16, 9)], pump=pump, script=script)


class DualSense(_Narrow):
    """A DualSense at full speed: audio both ways beside the pad, with the feature reports the PC's drivers ask for.
    Its gyro, accelerometer and a finger on the touchpad change in every report. Every calibration value, address
    and date is made up."""

    kind, first, other = "dualsense", 0x20, 0x40
    ep, OUT_EP = 0x84, 0x03
    SPEAKER_EP, SPEAKER_IF, SPEAKER_SIZE = 0x01, 1, 392
    MIC_EP, MIC_IF, MIC_SIZE = 0x82, 2, 192
    HID_IF = 3
    PULLED = 0x08       # R2's button bit, on whenever the trigger is off its rest
    CONFIG = bytes.fromhex(
        "0902e300040100c0fa" "090400000001010000" "0a240100014900020102" "0c2402010101060433000000"
        "0c2406020101030000000000" "092403030103040200" "0c2402040204030100000000" "092406050401030000"
        "092403060101010500" "090401000001020000" "090401010101020000" "07240101010100" "0b2402010402100180bb00"
        "090501098801010000" "07250101000000" "090402000001020000" "090402010101020000" "07240106010100"
        "0b2402010202100180bb00" "09058205c400010000" "07250100000000" "090403000203000000" "092111010001222101"
        "07058403400004" "07050303400004")
    DESC = bytes.fromhex(
        "05010905a1018501093009310932093509330934150026ff007508950681020600ff092095018102050109391500250735004"
        "63b016514750495018142650005091901290f150025017501950f81020600ff0921950d81020600ff0922150026ff00750895"
        "34810285020923952f9102850509339528b10285080934952fb102850909249513b102850a0925951ab102850b09419529b10"
        "2850c09429529b10285200926953fb102852109279504b10285220940953fb10285800928953fb10285810929953fb1028582"
        "092a9509b1028583092b953fb1028584092c953fb1028585092d9502b10285a0092e9501b10285e0092f953fb10285f009309"
        "53fb10285f10931953fb10285f20932950fb10285f40935953fb10285f509369503b102c0")

    def report(self, k, s):
        r = bytearray(64)
        r[0], r[1:5] = 0x01, bytes([_byte(s.lx), 128, 128, self._mark(k)])
        r[6], r[7] = round(255 * s.rt), k
        r[8] = 0x08 | (self.first if s.first else 0) | (self.other if s.others else 0)
        r[9] = self.PULLED if r[6] else 0
        r[16:28] = struct.pack("<6h", 40 * k, -30 * k, 20 * k, 100 * k, 8192, -50 * k)
        x, y = 300 + 40 * k, 400 + 10 * k
        r[33:37] = bytes([1, x & 0xFF, x >> 8 | (y & 0x0F) << 4, y >> 4])
        r[37], r[53] = 0x80, 0x2A
        return bytes(r)

    def read(self, d):
        if len(d) != 64 or d[0] != 0x01:
            return None
        hat, faces, others = d[8] & 0x0F, d[8] & 0xF0, d[9] & ~self.PULLED
        rest = d[:1] + d[11:]       # without the controls above and byte 7, the pad's own report count
        return Read(self._number(d[4]), State((d[1] - 128) / 128, d[6] / 255, bool(faces & self.first),
                                              _bits(faces & ~self.first) + _bits(others) + _bits(d[10]) + (hat != 8)),
                    ((d[2] - 128) / 128, (d[3] - 128) / 128, d[5] / 255), bytes(rest),
                    bool(d[9] & self.PULLED) == (d[6] > 0))

    def _ctrl(self):
        calibration = b"\x05" + struct.pack("<17h", 0, 0, 0, 8800, -8800, 8800, -8800, 8800, -8800, 540, 540, 8192,
                                            -8192, 8192, -8192, 8192, -8192) + bytes(6)
        firmware = bytearray(64)
        firmware[:20], firmware[44:46] = b"\x20Jan 01 2026" + b"00:00:00", struct.pack("<H", 0x0224)
        out = []
        for value, reply in ((0x0305, calibration), (0x0309, b"\x09" + bytes.fromhex("010000000002") + bytes(13)),
                             (0x0320, bytes(firmware)), (0x0101, self.report(0, AT_REST))):
            out += core.ctrl_record(0xA1, 0x01, value, self.HID_IF, reply)
        for unit in (0x0200, 0x0500):
            out += core.ctrl_record(0xA1, 0x81, 0x0100, unit, b"\x00")
            for req, db in ((0x81, 0), (0x82, -100), (0x83, 0), (0x84, 1)):
                out += core.ctrl_record(0xA1, req, 0x0200, unit, struct.pack("<h", db * 256))
            out += core.ctrl_record(0x21, 0x01, 0, unit, any_wv=True)
        return (out + core.ctrl_record(0xA2, 0x81, 0x0100, self.SPEAKER_EP, (48000).to_bytes(3, "little"))
                + core.ctrl_record(0x22, 0x01, 0x0100, self.SPEAKER_EP))

    def personality(self, pump, script):
        return core.Personality(
            speed=core.SPEED_FULL, configs=[self.CONFIG], hid_report=self.DESC, ctrl=self._ctrl(),
            device=bytes.fromhex("12010002000000404c05e60c000101020001"),
            qualifier=bytes.fromhex("0a060002000000400100"), strings=_strings("Maker", "Wireless Controller"),
            endpoints=[core.EndpointSpec(self.ep, 3, 1, 64, 64), core.EndpointSpec(self.OUT_EP, 3, 1, 64),
                       core.EndpointSpec(self.SPEAKER_EP, 1, 1, self.SPEAKER_SIZE, self.SPEAKER_SIZE, alt=1),
                       core.EndpointSpec(self.MIC_EP, 1, 1, self.MIC_SIZE + 4, self.MIC_SIZE, alt=1)],
            pump=pump, script=script, alt_model=1,
            # Once the PC opens the microphone, packet k of a numbered pattern, k from 0. Four ticks a frame keep one
            # ready for every poll.
            pump2=core.Pump(self.MIC_EP, 250, sim_module("personality").GEN_NUMBERED))


PADS = {p.kind: p for p in (XInputPad(), GipPad(), DualSense(), HidPad())}


def leave_audio(usb):
    """Take the PC's audio driver off a clone, so nothing on the desktop streams to the pad."""
    had = [os.path.basename(os.path.dirname(link)) for link in sorted(glob.glob(f"/sys/bus/usb/devices/{usb}:*/driver"))
           if os.path.basename(os.readlink(link)) == "snd-usb-audio"]
    for interface in had:       # the driver lets go of a card's other interfaces with the first
        if os.path.exists(f"/sys/bus/usb/devices/{interface}/driver"):
            with open("/sys/bus/usb/drivers/snd-usb-audio/unbind", "w") as f:
                f.write(interface)


@contextlib.contextmanager
def polled(usb):
    """Keep the PC polling a clone's pad: its input nodes held open, unread."""
    fds = [os.open(n, os.O_RDONLY | os.O_NONBLOCK) for n in usb_nodes(usb)]
    try:
        yield
    finally:
        for fd in fds:
            os.close(fd)


def present(ctx, leg):
    """The clone's USB port with `leg`'s pad behind the box, its drivers settled and its audio left alone."""
    usb = ctx.device(leg).usb
    time.sleep(SETTLE_S)
    leave_audio(usb)
    return usb


class StockPad:
    """Stock's pad commands. Controls are numbered: 0 to 9 and 16 up are buttons, 11 the right trigger, 12 the left
    stick's X. `km.controller` sets one control and leaves the rest native."""

    def __init__(self, box, pad):
        self.box, self.first, self.other = box, 0, 1

    def learn(self, secs=0.5):
        """Which control the pad's first face button is, from stock's stream of native changes: a generic pad's
        descriptor doesn't say."""
        self.box.drain()
        self.box.send("km.controller_buttons(2,1)")
        time.sleep(secs)
        got = self.box.drain()
        self.box.send("km.controller_buttons(0)")
        ids = {c for _, kind, c, _ in stock_events([(0, got)]) if kind == "button"}
        if ids:
            self.first = min(ids)
            self.other = 0 if self.first == 1 else 1
        return self.first

    def _set(self, control, value):
        self.box.send(f"km.controller({control},{value})")

    def stick(self, v):
        self._set(12, round(STICK * v))

    def trigger(self, v):
        self._set(11, round(1023 * v))

    def press_first(self):
        self._set(self.first, 1)

    def press_other(self):
        self._set(self.other, 1)

    def together(self, lx, rt):
        self.box.send(f"km.controller_state({1 << self.other},0,0,{round(1023 * rt)},{round(STICK * lx)},0,0,0)")

    def block_stick(self):
        self.box.send("km.controller_mask(12,4)")

    def block_right(self):
        self.box.send("km.controller_mask(12,3)")

    def block_trigger(self):
        self.box.send("km.controller_mask(11,1)")

    def block_first(self):
        self.box.send(f"km.controller_mask({self.first},1)")

    def steer_on(self):
        pass

    def steer(self, x):
        self.box.send(f"km.controller_state(0,0,0,0,{x},0,0,0)")

    def clear(self):
        for control in (11, 12, self.first):
            self.box.send(f"km.controller_mask({control},0)")
        self.box.send("km.controller_clear()")


class MediusPad:
    """Medius's pad commands. A `MOVE` adds to the native value, so setting a control locks it first. Every `MOVE` here
    is the default form, which the box spreads over the interval between commands."""

    def __init__(self, box, pad):
        self.d, self.m = box.device, box.medius
        b = self.m.PadButton
        self.first, self.other = (b.N1, b.N2) if pad.kind == "hid" else (b.SOUTH, b.EAST)

    def learn(self):
        return int(self.first)

    def stick(self, v):
        self.steer_on()
        self.steer(round(STICK * v))

    def trigger(self, v):
        self.block_trigger()
        self.d.move_trigger(self.m.PadTrigger.RIGHT, round(TRIGGER * v))

    def press_first(self):
        self.d.press(self.first)

    def press_other(self):
        self.d.press(self.other)

    def together(self, lx, rt):
        self.stick(lx)
        self.trigger(rt)
        self.press_other()

    def block_stick(self):
        self.d.lock(self.m.PadAxis.LEFT_X, self.m.Direction.BOTH)

    def block_right(self):
        self.d.lock(self.m.PadAxis.LEFT_X, self.m.Direction.POSITIVE)

    def block_trigger(self):
        self.d.lock(self.m.PadAxis.RIGHT_TRIGGER, self.m.Direction.BOTH)

    def block_first(self):
        self.d.lock(self.first, self.m.Direction.BOTH)

    def steer_on(self):
        self.block_stick()

    def steer(self, x):
        self.d.move_stick(self.m.PadStick.LEFT, x, 0)

    def clear(self):
        self.d.reset()


def commands(box, pad):
    return (StockPad if box.kind == "stock" else MediusPad)(box, pad)


def from_port(events, dev):
    """(ts, bytes) of what the control port gave the PC, from a usbmon capture that kept every byte."""
    out = []
    for e in events:
        if e.dev == dev and e.xfer == 3 and e.ep & 0x80 and e.kind == "C" and e.len:
            if len(e.data) < e.len:
                raise RuntimeError(f"usbmon kept {len(e.data)} of a {e.len}-byte transfer from the control port")
            out.append((e.ts, e.data))
    return out


def _framed(chunks, sof, header):
    """(ts of its last byte, frame) of each frame in `chunks`: `header(buf)` gives a frame's length, or None for a
    start byte that opens none."""
    buf, stamps, i = bytearray(), [], 0
    for ts, data in chunks:
        buf += data
        stamps += [ts] * len(data)
    while True:
        i = buf.find(sof, i)
        if i < 0 or i + 5 > len(buf):
            return
        n = header(buf[i:i + 5])
        if n is None or i + n > len(buf):
            i += 1
            continue
        yield stamps[i + n - 1], bytes(buf[i:i + n])
        i += n


def stock_events(chunks):
    """Stock's binary pad events in `chunks`, (ts, "button" or "axis", control, value)."""
    out = []
    for ts, f in _framed(chunks, b"\xde\xad", lambda h: 5 + (h[2] | h[3] << 8) if h[4] == 0x75 else None):
        if len(f) == 9 and f[5] in (1, 2) and f[6] != 255:
            kind = "axis" if f[5] == 1 else "button"
            out.append((ts, kind, f[6], struct.unpack_from("<h" if kind == "axis" else "<H", f, 7)[0]))
    return out


USAGE_EVENT, PAD_EVENT, PAD_BUTTONS, PAD_AXES = 0x0F, 0x20, 12, 13


def medius_events(chunks):
    """Medius's pad events in `chunks`, as `stock_events` gives them: a button event tells whether any is down (value 1
    or 0), an axis event the left stick's X (control 12)."""
    out = []
    events = (USAGE_EVENT, PAD_EVENT)
    for ts, f in _framed(chunks, b"\xa5", lambda h: 7 + (h[3] | h[4] << 8) if h[1] in events else None):
        body = f[5:-2]
        if frames.crc16(f[1:-2]) != f[-2] | f[-1] << 8:
            continue
        if f[1] == USAGE_EVENT and body[5] == PAD_BUTTONS:
            out.append((ts, "button", 0, int(body[7] > 0)))
        elif f[1] == PAD_EVENT and body[5] == PAD_AXES:
            out.append((ts, "axis", 12, struct.unpack_from("<h", body, 7)[0]))
    return out


@dataclass
class Tally:
    """The reports a pad made during a capture against the ones that reached the PC."""

    native: int             # reports the pad made
    whole: int              # of those, the ones that arrived, and said what was wanted every time they did
    uneven: int             # gaps between native reports that didn't last the pad's interval within 5%
    wrong: dict | None      # the first report that said something else


def tally(pad, reports, span, want=lambda r: native(r.number)):
    """Judge the (ts, bytes) reports that came within `span`, (start, end) in us. `want(read)` is the state a report
    has to say.

    Each report's number is placed by the time it came, so a gap longer than the script still counts in full. A box
    that reads the pad too slowly skips no number, so the span's length sets the least the pad made."""
    got = [(ts, r) for ts, d in reports if span[0] <= ts <= span[1] for r in [pad.read(d)] if r]
    named = [(ts, r) for ts, r in got if r.number is not None]
    right, wrong = {}, None
    for ts, r in got:
        ok = r.number is not None and pad.matches(r, want(r))
        if not ok and wrong is None:
            wrong = {"number": r.number, "state": list(r.state), "still": list(r.still)}
        if r.number is not None:
            due = named[0][1].number + (ts - named[0][0]) / REPORT_US
            k = r.number + NUMBERS * round((due - r.number) / NUMBERS)
            right[k] = right.get(k, True) and ok
    made = max(max(right) - min(right) + 1 if right else 0, int((span[1] - span[0]) / REPORT_US) - EDGE)
    kept = sum(abs(b - a - REPORT_US) <= REPORT_US / 20 for (a, _), (b, _) in zip(got, got[1:]))
    return Tally(made, sum(right.values()), max(0, made - 1 - kept), wrong)
