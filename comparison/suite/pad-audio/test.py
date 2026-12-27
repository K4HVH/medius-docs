"""A DualSense's audio through the box: the speaker and haptics stream from the PC and the microphone stream to it.

The PC opens each stream on the clone and runs both at once for 5 s, one packet a millisecond, as its audio driver
does. Every packet carries its number in every word: the emulator judges the speaker's packets, this program the
microphone's, each from the first that arrives. A box that leaves the pad's audio out of the clone reads so."""
import ctypes
import os
import select
import struct
import threading
import time

from medius_compare import pads
from medius_shapes.personalities import sim_module

SECS = 5.0
URBS, PACKETS = 8, 8
STEP = 0x01000193
ISO_ASAP = 0x02
EVERY, SOME, ABSENT = "Every packet arrives", "Some packets lost", "Audio interfaces left out"
SHAPES = {"pad-dualsense": pads.PADS["dualsense"].shape}


def _numbered(k, size):
    """Packet k: 32-bit little-endian words, word i being k + i * STEP."""
    return struct.pack(f"<{size // 4}I", *((k + i * STEP) & 0xFFFFFFFF for i in range(size // 4)))


class _Heard:
    """Counts over the microphone's packets, from the first numbered one."""

    def __init__(self):
        self.packets = self.lost = self.wrong = self.empty = 0
        self.last = None

    def take(self, p):
        if not p:
            self.empty += self.last is not None
            return
        self.packets += 1
        k = struct.unpack_from("<I", p)[0] if len(p) >= 4 else 0
        if p != _numbered(k, pads.DualSense.MIC_SIZE):
            self.wrong += 1
            return
        if self.last is not None:
            step = (k - self.last) & 0xFFFFFFFF
            if not 0 < step < 0x80000000:
                self.wrong += 1
                return
            self.lost += step - 1
        self.last = k


class _Stream:
    """One isochronous endpoint kept busy through usbfs. `heard` takes an IN stream's packets; without it the stream
    sends numbered ones."""

    def __init__(self, node, interface, ep, size, heard=None):
        self.fs = sim_module("usbfs")
        self.dev = self.fs.RawDevice(node)
        self.dev.claim(interface)
        self.interface, self.ep, self.size, self.heard = interface, ep, size, heard
        self.k = self.errors = self.dry = 0
        self.running, self.failed, self.live = True, None, {}

        class IsoUrb(ctypes.Structure):
            _fields_ = self.fs.Urb._fields_ + [("frame", (ctypes.c_uint * 3) * PACKETS)]

        ready = [self._fill(IsoUrb(), ctypes.create_string_buffer(size * PACKETS)) for _ in range(URBS)]
        self._setting(1)
        for urb, buf in ready:
            self._queue(urb, buf)
        self.t = threading.Thread(target=self._run, daemon=True)
        self.t.start()

    def _setting(self, alt):
        self.fs._ioctl(self.dev.fd, self.fs._ioc(2, 4, 8), struct.pack("<II", self.interface, alt))

    def _fill(self, urb, buf):
        for i in range(PACKETS):
            urb.frame[i][0], urb.frame[i][1], urb.frame[i][2] = self.size, 0, 0
            if self.heard is None:
                ctypes.memmove(ctypes.addressof(buf) + i * self.size, _numbered(self.k, self.size), self.size)
                self.k += 1
        urb.type, urb.endpoint, urb.flags = self.fs.TYPE_ISO, self.ep, ISO_ASAP
        urb.buffer, urb.buffer_length = ctypes.cast(buf, ctypes.c_void_p), self.size * PACKETS
        urb.actual_length = urb.error_count = urb.status = 0
        urb.number_of_packets = PACKETS
        return urb, buf

    def _queue(self, urb, buf):
        self.live[ctypes.addressof(urb)] = (urb, buf)
        self.fs._ioctl(self.dev.fd, self.fs.SUBMITURB, ctypes.byref(urb))

    def _run(self):
        poll, got = select.poll(), ctypes.c_void_p()
        poll.register(self.dev.fd, select.POLLOUT)
        try:
            while self.live:
                poll.poll(200)
                done = 0
                while self.live:
                    try:
                        self.fs._ioctl(self.dev.fd, self.fs.REAPURBNDELAY, ctypes.byref(got))
                    except BlockingIOError:
                        break
                    urb, buf = self.live.pop(got.value)
                    done += 1
                    if self.running:
                        self.dry += done == URBS
                        self._take(urb, buf)
                        self._queue(*self._fill(urb, buf))
        except OSError as e:
            self.failed = e

    def _take(self, urb, buf):
        for i, (_, actual, status) in enumerate(urb.frame):
            self.errors += bool(status)
            if self.heard is not None and not status:
                self.heard.take(ctypes.string_at(ctypes.addressof(buf) + i * self.size, actual))

    def close(self):
        self.running = False
        self.t.join(URBS * PACKETS / 1000 + 0.5)
        try:
            self._setting(0)
        except OSError:
            pass
        self.dev.close()
        if self.failed:
            raise RuntimeError(f"endpoint {self.ep:#04x}: {self.failed}")
        if self.dry:
            raise RuntimeError(f"the PC fell behind endpoint {self.ep:#04x}'s stream")


def _node(usb):
    at = []
    for name in ("busnum", "devnum"):
        with open(f"/sys/bus/usb/devices/{usb}/{name}") as f:
            at.append(int(f.read()))
    return "/dev/bus/usb/{:03d}/{:03d}".format(*at)


def _outcome(packets, faults):
    return EVERY if packets >= SECS * 1000 * 0.98 and not faults else SOME


def run(ctx):
    d = pads.DualSense
    usb = pads.present(ctx, "pad")
    if not all(os.path.isdir(f"/sys/bus/usb/devices/{usb}:1.{i}") for i in (d.SPEAKER_IF, d.MIC_IF)):
        return {"speaker": ABSENT, "microphone": ABSENT}
    link, heard, streams = ctx.sim(), _Heard(), []
    try:
        if link.isostat() is None:
            raise RuntimeError("the emulator's build doesn't count isochronous packets")
        node = _node(usb)
        with pads.polled(usb):
            try:
                streams.append(_Stream(node, d.SPEAKER_IF, d.SPEAKER_EP, d.SPEAKER_SIZE))
                streams.append(_Stream(node, d.MIC_IF, d.MIC_EP, d.MIC_SIZE + 4, heard))
                time.sleep(SECS)
                played = link.isostat()
            finally:
                for s in streams:
                    s.close()
    finally:
        link.close()
    r = {"speaker_counts": played, "microphone_counts": vars(heard),
         "errors": [s.errors for s in streams],
         "speaker": _outcome(played["packets"], played["lost"] + played["repeated"] + played["short"] + played["bad"]),
         "microphone": _outcome(heard.packets, heard.lost + heard.wrong + heard.empty)}
    ctx.log(str(r))
    return r
