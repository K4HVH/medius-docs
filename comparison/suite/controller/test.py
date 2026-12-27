"""Controllers through the box: relay, and each box's pad commands.

Three pads scripted on the sim, each moving its left stick through set values:
  xinput  XInput (vendor class, no HID interface) under IDs the PC's pad driver binds to, a 20-byte report every 8 ms
  hidpad  a generic HID gamepad (two sticks, two triggers, a hat, 16 buttons), every 4 ms
  gip     GIP (one vendor interface with an interrupt IN and OUT) under IDs the PC's pad driver binds to, every 4 ms;
          the sim records what the PC's driver sends it at start-up
Per pad: whether the clone enumerates and the PC's driver binds, and whether every stick value reaches the PC and no
other does (read off the pad's evdev node for 2.6 s, one pass over the values). On stock, also whether
km.controller_physical() reads the pad.

Then the same three at rest, one report every 50 intervals, driven by the box: the left stick X to 12345 and back,
and a face button pressed and released, 50 times each. Every command waits for the last one's effect, then 30-60 ms.
Timed from the command to the kernel's event on that node: the stick's first change, the stick at the value set, and
the button's edge. Stock gets km.controller_state with the pad's whole state. Medius gets MOVE with NOW for the stick,
since a plain one is spread over the interval between commands, and INJECT press and soft-release for the button. A
Medius MOVE adds to the native stick and stock's value replaces it: on a pad at rest both set the same value. Stock:
ERR replies per pad."""
import fcntl
import os
import random
import struct
import time

from medius_compare import sim_log, stats
from medius_compare.capture import EV, EV_KEY, EV_SYN, EvCap, SYN_DROPPED, mono
from medius_compare.devices import LegUnavailable, usb_nodes
from medius_shapes import core

LX_STEPS = [0, 8000, 16000, -8000, -16000, 30000]
HID_XS = [0x80, 0xC0, 0xFF, 0x40, 0x00, 0x90]
REST = 6
STICK = 12345
CYCLES = 50
GAP_S = (0.03, 0.06)
WAIT_S = 0.5
SETTLE_S = 3.0
SEEN_S = 2.6
EV_ABS, ABS_X = 3, 0
EVIOCGBIT_ABS = 0x80404523


def _xinput_report(lx=0, ly=0, rx=0, ry=0, lt=0, rt=0, buttons=0):
    return struct.pack("<BBHBBhhhh6x", 0x00, 0x14, buttons, lt, rt, lx, ly, rx, ry)


def xinput_pad(steps=LX_STEPS):
    recs = [r for v in steps for r in ((1, _xinput_report(lx=v)), (49, b""))]
    dev = core.device_desc(0x045E, 0x028E, 1, mps0=8, bcd_dev=0x0114, dev_class=0xFF, dev_sub=0xFF, dev_proto=0xFF,
                           i_man=1, i_prod=2, i_ser=3)
    eps = ([core.EndpointSpec(0x81, 3, 1, 32, 20), core.EndpointSpec(0x82, 3, 1, 32, 0),
            core.EndpointSpec(0x83, 3, 1, 32), core.EndpointSpec(0x84, 3, 1, 32)]
           + [core.EndpointSpec(a, 3, 1, 32) for a in (0x01, 0x02, 0x03)])
    ctrl = (core.ctrl_record(0xC1, 0x01, 0x0100, 0, core.XINPUT_CAPS)
            + core.ctrl_record(0xC0, 0x01, 0x0000, 0, core.XINPUT_SERIAL)
            + core.ctrl_record(0x80, 0x06, 0x0304, 0x0409, core.XINPUT_STRINGS[3]))
    return core.Personality(speed=core.SPEED_FULL, device=dev, configs=[core.XINPUT_CFG],
                            strings=[bytes([4, 3, 0x09, 0x04])] + core.XINPUT_STRINGS[:3], endpoints=eps,
                            pump=core.Pump(0x81, 8000, core.GEN_SCRIPT), script=core.script(recs), ctrl=ctrl,
                            hooks=core.EnumHooks(ep0_mps=8))


HIDPAD_DESC = bytes.fromhex(
    "05010905a101"
    "05091901291015002501750195108102"
    "05010939150025073500463b016514750495018142"
    "750495018103"
    "6500"
    "0930093109320935150026ff0075089504810209330934150026ff00750895028102"
    "c0")


def _hidpad_report(x=0x80, y=0x80, z=0x80, rz=0x80, lt=0, rt=0, buttons=0, hat=8):
    return struct.pack("<HBBBBBBB", buttons, hat & 0x0F, x, y, z, rz, lt, rt)


def hid_pad(steps=HID_XS):
    recs = [r for v in steps for r in ((1, _hidpad_report(x=v)), (49, b""))]
    iface = (bytes([9, 4, 0, 0, 1, 3, 0, 0, 0]) + bytes([9, 0x21, 0x11, 1, 0, 1, 0x22, len(HIDPAD_DESC), 0])
             + bytes([7, 5, 0x81, 3, 16, 0, 4]))
    cfg = bytes([9, 2, 9 + len(iface), 0, 1, 1, 0, 0x80, 50]) + iface
    return core.Personality(speed=core.SPEED_FULL, device=core.device_desc(0x214E, 0x7201, 1), configs=[cfg],
                            strings=[bytes([4, 3, 0x09, 0x04])], hid_report=HIDPAD_DESC,
                            endpoints=[core.EndpointSpec(0x81, 3, 1, 16, 9)],
                            pump=core.Pump(0x81, 4000, core.GEN_SCRIPT), script=core.script(recs))


GIP_CFG = bytes.fromhex(
    "0902" "2000" "01" "01" "00" "a0" "fa"
    "0904000002ff47d000" "07058103400004" "07050103400004")


def _gip_report(seq, lx=0):
    body = struct.pack("<HHHhhhh", 0, 0, 0, lx, 0, 0, 0) + bytes(4)
    return bytes([0x20, 0x00, seq & 0xFF, len(body)]) + body


def gip_pad(steps=LX_STEPS):
    recs = [r for i, v in enumerate(steps) for r in ((1, _gip_report(i, v)), (49, b""))]
    dev = core.device_desc(0x045E, 0x02EA, 1, mps0=64, bcd_dev=0x0408, dev_class=0xFF, dev_sub=0x47, dev_proto=0xD0,
                           i_man=1, i_prod=2, i_ser=3)
    eps = [core.EndpointSpec(0x81, 3, 1, 64, 18), core.EndpointSpec(0x01, 3, 1, 64)]
    return core.Personality(speed=core.SPEED_FULL, device=dev, configs=[GIP_CFG],
                            strings=[bytes([4, 3, 0x09, 0x04]), core.sd("Maker"), core.sd("Pad"), core.sd("0001")],
                            endpoints=eps, pump=core.Pump(0x81, 4000, core.GEN_SCRIPT), script=core.script(recs))


SHAPES = {"xinput-pad": xinput_pad, "hid-pad": hid_pad, "gip-pad": gip_pad,
          "xinput-pad-rest": lambda: xinput_pad([0] * REST), "hid-pad-rest": lambda: hid_pad([0x80] * REST),
          "gip-pad-rest": lambda: gip_pad([0] * REST)}
PADS = ("xinput", "hidpad", "gip")
# ABS_X at rest and at STICK, and the error allowed: the PC's Xbox pad driver declares a fuzz of 16.
RANGE = {"xinput": (0, STICK, 16), "hidpad": (0x80, 176, 1), "gip": (0, STICK, 16)}


class PadCap(EvCap):
    """A pad's evdev node: `frames` holds its ABS_X and button events, (t, type, value, code)."""

    def feed(self, data):
        data = self._rem + data
        n = len(data) - len(data) % EV.size
        self._rem = data[n:]
        for i in range(0, n, EV.size):
            sec, usec, typ, code, val = EV.unpack_from(data, i)
            first, self._first = self._first, False
            if typ == EV_KEY or (typ, code) == (EV_ABS, ABS_X):
                with self.lock:
                    self.frames.append((sec + usec / 1e6, typ, val, code))
            elif (typ, code) == (EV_SYN, SYN_DROPPED) and not first:
                self.syn_dropped += 1


def _interfaces(usb):
    d = f"/sys/bus/usb/devices/{usb}"
    out = []
    for it in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if it.startswith(usb + ":"):
            drv = f"{d}/{it}/driver"
            out.append([int(it.rsplit(".", 1)[1]), os.path.basename(os.path.realpath(drv)) if os.path.exists(drv)
                        else None])
    return sorted(out)


def _abs_nodes(usb):
    out = []
    for n in usb_nodes(usb):
        if "/input/" not in n:
            continue
        try:
            fd = os.open(n, os.O_RDONLY | os.O_NONBLOCK)
        except OSError:
            continue
        bits = bytearray(8)
        try:
            fcntl.ioctl(fd, EVIOCGBIT_ABS, bits)
        except OSError:
            bits = bytearray(8)
        finally:
            os.close(fd)
        if bits[0] & 1:
            out.append(n)
    return out


def _abs_x_seen(node, secs):
    cap = PadCap(node)
    try:
        time.sleep(secs)
        return sorted({v for _, typ, v, _ in cap.take() if typ == EV_ABS})
    finally:
        cap.close()


def _present(ctx, leg, r):
    """The clone's USB port and stick nodes, or None with the reason in `r`."""
    try:
        usb = ctx.device(leg).usb
    except LegUnavailable as e:
        r.update(cloned=False, error=str(e))
        return None
    r["cloned"] = True
    time.sleep(SETTLE_S)
    r["interfaces"] = _interfaces(usb)
    r["abs_nodes"] = _abs_nodes(usb)
    return r["abs_nodes"]


def _pad(ctx, pad):
    r = {"pad": pad}
    nodes = _present(ctx, pad, r)
    if nodes is None:
        return r
    r["pad_out_log"] = sim_log.out_log(ctx)
    if nodes:
        r["abs_x_seen"] = _abs_x_seen(nodes[0], SEEN_S)
    if ctx.box_name == "stock":
        r["km_device"] = ctx.box.query("km.device()")
        r["controller_physical"] = ctx.box.query("km.controller_physical()")
        r["controller_state_q"] = ctx.box.query("km.controller_state()")
    return r


def _controls(box, pad):
    """The box's commands for the left stick X (0 hands it back) and for a face button."""
    if box.kind == "stock":
        return (lambda x: box.send(f"km.controller_state(0,0,0,0,{x},0,0,0)"),
                lambda down: box.send(f"km.controller_state({int(down)},0,0,0,0,0,0,0)"))
    d, m = box.device, box.medius
    face = m.PadButton.N1 if pad == "hidpad" else m.PadButton.SOUTH
    return (lambda x: d.move_stick_now(m.PadStick.LEFT, x, 0),
            lambda down: (d.press if down else d.soft_release)(face))


def _timed(cap, send, *hits):
    """Seconds from `send` to the first event each of `hits` accepts, None for one that never came."""
    cap.take()
    t0 = mono()
    send()

    def after(events):
        return [next((t - t0 for t, typ, v, _ in events if t > t0 and hit(typ, v)), None) for hit in hits]

    return after(cap.wait(lambda events: None not in after(events), WAIT_S))


def _drive(box, cap, pad):
    stick, button = _controls(box, pad)
    rest, at, near = RANGE[pad]
    got = {k: [] for k in ("stick_moves", "stick_set", "stick_leaves", "stick_back", "press", "release")}

    def step(keys, send, *hits):
        for k, t in zip(keys, _timed(cap, send, *hits)):
            got[k].append(t)
        time.sleep(random.uniform(*GAP_S))

    def off(x):
        return lambda typ, v: typ == EV_ABS and abs(v - x) > near

    def on(x):
        return lambda typ, v: typ == EV_ABS and abs(v - x) <= near

    def edge(down):
        return lambda typ, v: typ == EV_KEY and v == down

    try:
        for _ in range(CYCLES):
            step(("stick_moves", "stick_set"), lambda: stick(STICK), off(rest), on(at))
            step(("stick_leaves", "stick_back"), lambda: stick(0), off(at), on(rest))
            step(("press",), lambda: button(True), edge(1))
            step(("release",), lambda: button(False), edge(0))
    finally:
        stick(0)
        button(False)
    return {k: {**stats.summary([t for t in ts if t is not None]), "missed": ts.count(None)} for k, ts in got.items()}


def _driven(ctx, pad):
    r = {"pad": pad}
    nodes = _present(ctx, f"{pad}-rest", r)
    if not nodes:
        return r
    stock = ctx.box_name == "stock"
    cap = PadCap(nodes[0])
    try:
        if stock:
            ctx.box.drain()
        r.update(_drive(ctx.box, cap, pad))
        if stock:
            r["refused"] = ctx.box.drain().count(b"ERR")
    finally:
        cap.close()
    return r


def _sticks(r, sent):
    bound = bool(r.get("interfaces")) and r["interfaces"][0][1] is not None
    ok = r.get("cloned") and bound and set(r.get("abs_x_seen") or []) == set(sent)
    return "Unchanged" if ok else "Changed"


def _reaches(r):
    return "Reaches the controller" if (r.get("pad_out_log") or {}).get("packets") else "Lost"


def _arrive(r):
    timed = [v for v in r.values() if isinstance(v, dict) and "missed" in v]
    return "All arrive" if timed and not any(v["missed"] for v in timed) else "Some lost"


def _outcomes(results, driven):
    by = {r["pad"]: r for r in results}
    return {"pass-pad-xinput": _sticks(by.get("xinput", {}), LX_STEPS),
            "pass-pad-hid": _sticks(by.get("hidpad", {}), HID_XS),
            "pass-pad-gip": _sticks(by.get("gip", {}), LX_STEPS),
            "pass-pad-out-xinput": _reaches(by.get("xinput", {})),
            "pass-pad-out-gip": _reaches(by.get("gip", {})),
            **{f"pass-pad-drive-{r['pad']}": _arrive(r) for r in driven}}


def run(ctx):
    results, driven = [], []
    for out, test in ((results, _pad), (driven, _driven)):
        for pad in PADS:
            out.append(test(ctx, pad))
            ctx.log(str(out[-1]))
    return {"results": results, "driven": driven, "outcomes": _outcomes(results, driven)}
