"""What the PC sends a pad (rumble, trigger effects, lights) while a program moves the stick.

A stick command every millisecond throughout (stock km.controller_state, Medius a plain MOVE). The PC sends 100
different outputs 20 ms apart, as games do: the DualSense's output report through hidraw (rumble, both trigger
effects, light bar, player lights), the two Xbox pads' rumble through the PC's pad driver. The clone has to take all
100, and every OUT packet it took (usbmon on the PC's bus) must be in the real device's log, in number, order and
bytes. The pad driver keeps one packet waiting and overwrites it, so a clone slow to take them takes fewer."""
import fcntl
import os
import struct
import threading
import time

from medius_compare import frames, pads, sim_log, wire
from medius_compare.capture import EV
from medius_compare.devices import LegUnavailable, usb_nodes

COUNT, GAP_S = 100, 0.02
KINDS = ("dualsense", "xinput", "gip")
OUT_EP = {"dualsense": pads.DualSense.OUT_EP, "xinput": 0x01, "gip": 0x01}
LEVEL_AT = {"dualsense": 3, "xinput": 3, "gip": 8}      # the packet's byte that differs between all 100 outputs
SHAPES = {f"pad-{kind}": pads.PADS[kind].shape for kind in KINDS}
EV_FF, FF_RUMBLE = 0x15, 0x50
EVIOCSFF, EVIOCGBIT_FF = 0x40304580, 0x80104535
ALL, SOME = "All arrive", "Some lost"


def _sony(i):
    """Output report 0x02 with every part changed: motors, both trigger effects, player lights and colour."""
    r = bytearray(48)
    r[0:3] = bytes([0x02, 0x0F, 0x14])
    r[3], r[4] = i + 1, 255 - i
    r[11:14] = bytes([0x01, i, 100 + i])
    r[22:25] = bytes([0x01, 100 + i, i])
    r[44:48] = bytes([1 << i % 5, i, 2 * i, 255 - i])
    return bytes(r)


class _Hidraw:
    def __init__(self, node):
        self.fd = os.open(node, os.O_RDWR | os.O_NONBLOCK)

    def send(self, i):
        os.write(self.fd, _sony(i))


class _Rumble:
    """The pad driver's force feedback: one effect, uploaded again with new strengths and played."""

    def __init__(self, node):
        self.fd, self.id = os.open(node, os.O_RDWR | os.O_NONBLOCK), -1

    def send(self, i):
        effect = bytearray(struct.pack("<HhHHHHH2xHH28x", FF_RUMBLE, self.id, 0, 0, 0, 1000, 0,
                                       0x1000 + 0x200 * i, 0xF000 - 0x200 * i))
        fcntl.ioctl(self.fd, EVIOCSFF, effect)
        self.id = struct.unpack_from("<h", effect, 2)[0]
        os.write(self.fd, EV.pack(0, 0, EV_FF, self.id, 1))


def _rumbles(node):
    bits = bytearray(16)
    fd = os.open(node, os.O_RDONLY | os.O_NONBLOCK)
    try:
        fcntl.ioctl(fd, EVIOCGBIT_FF, bits)
    except OSError:
        return False
    finally:
        os.close(fd)
    return bool(bits[FF_RUMBLE // 8] >> FF_RUMBLE % 8 & 1)


def _output(kind, usb):
    nodes = usb_nodes(usb)
    if kind == "dualsense":
        node = next((n for n in nodes if "hidraw" in n), None)
        return _Hidraw(node) if node else None
    node = next((n for n in nodes if "/event" in n and _rumbles(n)), None)
    return _Rumble(node) if node else None


def _pad(ctx, kind):
    try:
        usb = pads.present(ctx, kind)
    except LegUnavailable as e:
        return {"cloned": False, "error": str(e), "outcome": SOME}
    out = _output(kind, usb)
    if out is None:
        return {"cloned": True, "error": "the PC can't send the clone rumble", "outcome": SOME}
    cmd, stop = pads.commands(ctx.box, pads.PADS[kind]), threading.Event()

    def steer():
        t0, i = time.monotonic(), 0
        while not stop.is_set():
            cmd.steer(1000 + 10 * (i % 1000))
            i += 1
            time.sleep(max(0.0, t0 + i / 1000 - time.monotonic()))

    t = threading.Thread(target=steer)
    try:
        with pads.polled(usb), wire.Wire([usb]) as w:
            time.sleep(0.5)
            sim_log.out_log(ctx)
            w.take()
            cmd.steer_on()
            t.start()
            for i in range(COUNT):
                out.send(i)
                time.sleep(GAP_S)
            time.sleep(1.5)
            stop.set()
            t.join()
            log = sim_log.out_log(ctx)
    finally:
        stop.set()
        if t.is_alive():
            t.join()
        cmd.clear()
        os.close(out.fd)
    if log is None:
        raise RuntimeError("the emulator didn't give its OUT log")
    sent = [e.data for e in w.events if e.dev == w.devs[0] and e.kind == "S" and e.xfer == 1 and e.ep == OUT_EP[kind]]
    taken = len({d[LEVEL_AT[kind]] for d in sent if len(d) > LEVEL_AT[kind]})
    ok = taken >= COUNT and log["packets"] == len(sent) and log["crc"] == frames.crc16(b"".join(sent))
    return {"cloned": True, "outputs": taken, "sent": len(sent), "log": log, "outcome": ALL if ok else SOME}


def run(ctx):
    got = {}
    for kind in KINDS:
        got[kind] = _pad(ctx, kind)
        ctx.log(f"{kind}: {got[kind]}")
    return got
